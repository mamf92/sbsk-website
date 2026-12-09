-- A password alone is not a sign-in for someone with a second factor
-- (migration 20261208233000_second_factor_gate). With a verified factor and an aal1 session the
-- database answers as if nobody were signed in; at aal2 everything is back. Users without a
-- verified factor are unchanged.
begin;
\ir helpers/auth.sql
select plan(33);
select tests.seed();

-- Ada (admin) and Anna (member) have a verified authenticator. Bjørn started one and never
-- finished it, which is no factor at all.
select tests.as_owner();
insert into auth.mfa_factors (user_id, status) values
  (tests.user_id('admin@example.no'), 'verified'),
  (tests.user_id('a@example.no'), 'verified'),
  (tests.user_id('b@example.no'), 'unverified');
insert into storage.buckets (id, name) values ('profile-images', 'profile-images')
  on conflict (id) do nothing;
insert into storage.objects (bucket_id, name)
values ('profile-images', tests.user_id('admin@example.no')::text || '/me.jpg');
insert into public.event_participants (event_id, supabase_id)
values ('evt-1', tests.user_id('b@example.no'));

-- Every table the API roles reach carries the restrictive policy.
select is(
  (select count(*)::int from pg_policies
   where schemaname = 'public' and policyname = 'Second factor first when one is set up'
     and permissive = 'RESTRICTIVE'),
  13,
  'all 13 reachable tables carry the second-factor policy'
);
select ok(not has_function_privilege('anon', 'public.mfa_satisfied()', 'execute'), 'anon cannot call mfa_satisfied');

-- ---------------------------------------------------------------------------------------------
-- Ada, password typed, code not yet: nothing.
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('admin@example.no', 'aal1');
select is(public.mfa_satisfied(), false, 'admin with a factor at aal1 has not satisfied the second factor');
select is(public.member_is_admin(), false, 'the admin role is not revealed before the code');
select is(public.admin_session(), false, 'no admin session before the code');
select is(public.member_is_active(), false, 'not even an active member before the code');
select is(public.current_member_id(), null, 'no member id before the code');
select is_empty('select 1 from public.profiles', 'own profile hidden before the code');
select is_empty('select 1 from public.members', 'own register row hidden before the code');
select is_empty('select 1 from public.member_directory', 'member directory empty before the code');
select is_empty('select 1 from public.event_attendees', 'attendee lists empty before the code');
select is_empty('select 1 from public.badges', 'badge list empty before the code');
select is_empty('select 1 from storage.objects', 'own profile photo hidden before the code');
select throws_ok('select public.export_my_data()', '42501', 'not_member', 'no data export before the code');
select is_empty('select * from public.my_badges()', 'no badges before the code');
select throws_ok('select public.rotate_member_card_token()', '42501', 'not_member', 'no card token before the code');
select throws_ok(
  $$insert into public.event_participants (event_id, supabase_id) values ('evt-2', auth.uid())$$,
  '42501', null, 'no event sign-up before the code'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('profile-images', auth.uid()::text || '/x.jpg')$$,
  '42501', null, 'no photo upload before the code'
);

-- A password sign-in is "fresh" for the account deletion check. It must still not be enough.
select tests.authenticate_as('admin@example.no', 'aal1');
select set_config(
  'request.jwt.claims',
  (current_setting('request.jwt.claims')::jsonb || jsonb_build_object(
    'amr', jsonb_build_array(jsonb_build_object('method', 'password', 'timestamp', extract(epoch from now())::bigint))
  ))::text,
  true
);
select throws_ok($$select public.erase_my_account('SLETT')$$, '42501', 'aal2_required', 'a fresh password alone cannot erase an account with a factor');

-- ---------------------------------------------------------------------------------------------
-- Ada after the code: everything back.
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('admin@example.no', 'aal2');
select is(public.mfa_satisfied(), true, 'aal2 satisfies the second factor');
select is(public.member_is_admin(), true, 'admin is an admin at aal2');
select is(public.admin_session(), true, 'admin session at aal2');
select isnt_empty('select 1 from public.profiles', 'profiles readable at aal2');
select isnt_empty('select 1 from storage.objects', 'own photo readable at aal2');

-- ---------------------------------------------------------------------------------------------
-- Anna, an ordinary member who set up a factor: the same rule.
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('a@example.no', 'aal1');
select is(public.member_is_active(), false, 'member with a factor is not active before the code');
select is_empty('select 1 from public.profiles', 'member''s own profile hidden before the code');
select tests.authenticate_as('a@example.no', 'aal2');
select is(public.member_is_active(), true, 'member with a factor is active after the code');
select is((select count(*)::int from public.profiles), 1, 'member reads their own profile after the code');

-- ---------------------------------------------------------------------------------------------
-- Bjørn, no verified factor: a password (or code) sign-in is the whole sign-in, as before.
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('b@example.no', 'aal1');
select is(public.mfa_satisfied(), true, 'an unverified factor does not count');
select is(public.member_is_active(), true, 'member without a factor is active at aal1');
select is((select count(*)::int from public.profiles), 1, 'member without a factor reads their own profile');
select isnt_empty('select 1 from public.member_directory', 'member without a factor sees the directory');
select is((select count(*)::int from public.event_participants), 1, 'member without a factor sees their own sign-up');

select * from finish();
rollback;
