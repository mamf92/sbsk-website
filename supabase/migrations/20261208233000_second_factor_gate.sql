-- A password alone is not a sign-in for someone who has set up a second factor.
--
-- Until now the aal2 boundary only guarded board data (admin_session()). A board member who had
-- typed the right password but not yet the authenticator code (an aal1 session) was still an
-- ordinary member to the database: they could read their own profile and register row, the
-- member directory and event attendee lists, export all their personal data, and erase their
-- own account. So a stolen password was enough for all of that, second factor or not.
--
-- The rule from here on: a user with a verified second factor gets nothing until the session is
-- aal2. A user with no factor is unchanged (a member signs in with a password or a code, and an
-- admin without a factor is sent to enrol one by the app). This follows Supabase's own
-- "enforce MFA for users who have enrolled" pattern (supabase.com/docs/guides/auth/auth-mfa).
--
-- Three layers:
-- 1. mfa_satisfied(): aal2, or no verified factor.
-- 2. The identity helpers every member policy, view and RPC builds on (member_is_active(),
--    current_member_id(), member_is_admin()) also require it, which covers the security definer
--    views (member_directory, event_attendees) and RPCs (export_my_data, my_badges,
--    rotate_member_card_token) that bypass row level security.
-- 3. A restrictive policy on every table the API roles can reach, for the own-row policies that
--    ask auth.uid() directly, and as a backstop for any future permissive policy.
--
-- Supabase Auth itself already refuses a password or factor change from an aal1 session of a
-- user with a verified factor, so those are not repeated here.

-- ---------------------------------------------------------------------------------------------
-- 1. The check
-- ---------------------------------------------------------------------------------------------
create or replace function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = (select auth.uid())
          and f.status = 'verified'
      );
$$;

revoke execute on function public.mfa_satisfied() from public, anon;
grant execute on function public.mfa_satisfied() to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. The identity helpers
-- ---------------------------------------------------------------------------------------------
-- member_is_admin() is also the client's "is this a board member?" probe. With a factor and no
-- code yet it now answers false, so the role is not revealed before the code either; the app
-- asks for the code first (requireAdminSession).
create or replace function public.member_is_admin()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select public.mfa_satisfied() and exists (
    select 1 from public.members
    where supabase_id = auth.uid()
      and is_admin = true
      and status = 'active'
  );
$$;

create or replace function public.member_is_active()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select public.mfa_satisfied() and exists (
    select 1 from public.members
    where supabase_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path to 'public'
as $$
  select id from public.members
  where supabase_id = auth.uid()
    and status = 'active'
    and public.mfa_satisfied();
$$;

-- The account deletion check reads the register by auth.uid() itself (so a just-disabled member
-- can still erase), so it needs the gate spelled out. A fresh password sign-in is "fresh" to
-- gdpr_fresh_sign_in(), which made a password alone enough to erase an account with a factor.
create or replace function public.erase_my_account_check()
returns uuid
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  m public.members;
begin
  if not public.mfa_satisfied() then
    raise exception 'aal2_required' using errcode = '42501';
  end if;
  -- Not current_member_id(): that is active members only, and a member the board has just
  -- disabled is still signed in until the token runs out.
  select * into m from public.members where supabase_id = auth.uid();
  if not found then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if not public.gdpr_fresh_sign_in() then
    raise exception 'reauth_required' using errcode = '42501';
  end if;
  -- The same rule protect_last_admin() enforces on the delete, asked early.
  if m.is_admin and m.status = 'active' and not exists (
    select 1 from public.members where id <> m.id and is_admin and status = 'active'
  ) then
    raise exception 'last_admin' using errcode = 'P0001';
  end if;
  return m.id;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. A restrictive policy on every table the API roles can reach
-- ---------------------------------------------------------------------------------------------
-- `(select …)` so Postgres evaluates it once per statement, not once per row.
do $$
declare
  t text;
begin
  foreach t in array array[
    'admin_audit_log', 'attendance', 'badges', 'contact_message_notes', 'contact_messages',
    'event_headcounts', 'event_participants', 'member_badges', 'member_notes', 'members',
    'membership_applications', 'membership_payments', 'profiles'
  ] loop
    execute format('drop policy if exists "Second factor first when one is set up" on public.%I', t);
    execute format(
      'create policy "Second factor first when one is set up" on public.%I '
      'as restrictive for all to authenticated '
      'using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end;
$$;

-- Profile photos. Other buckets are left alone.
drop policy if exists "Profile photos need the second factor when one is set up" on storage.objects;
create policy "Profile photos need the second factor when one is set up"
  on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'profile-images' or (select public.mfa_satisfied()))
  with check (bucket_id <> 'profile-images' or (select public.mfa_satisfied()));
