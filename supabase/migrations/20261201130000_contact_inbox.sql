-- Kontakt oss and the board's inbox «Meldinger» (docs/plans/redesign-contact-form.md and
-- docs/plans/board-inbox.md).
--
-- 1. The browser no longer inserts into contact_messages. One SECURITY DEFINER function,
--    submit_contact_message(), validates, drops honeypot and too-fast submits, rate limits and
--    stores. No email is sent yet; the email seam is board-inbox.md section 6.
-- 2. The board triages: status new → in_progress → done (or spam), who has it, internal notes.
--    Reads are aal2 admins only; every change goes through a function that checks
--    admin_session() and takes the actor from auth.uid().
-- 3. Retention: spam after 30 days, the rest after 12 months (as before), in run_retention().

create type public.contact_topic as enum ('membership', 'event', 'partnership', 'other');
create type public.contact_status as enum ('new', 'in_progress', 'done', 'spam');

alter table public.contact_messages
  add column topic public.contact_topic not null default 'other',
  add column locale text not null default 'nb' check (locale in ('nb', 'en')),
  add column status public.contact_status not null default 'new',
  add column assigned_to uuid references public.members (id) on delete set null,
  add column assigned_at timestamptz,
  add column done_at timestamptz,
  add column done_by uuid references public.members (id) on delete set null,
  add column sender_user_id uuid references auth.users (id) on delete set null,
  -- sha256 of a secret salt, the client IP and the day. Only for the rate limit; never shown.
  add column sender_key text;

create index contact_messages_created_idx on public.contact_messages (created_at desc);
create index contact_messages_sender_key_idx on public.contact_messages (sender_key, created_at);
create index contact_messages_email_idx on public.contact_messages (lower(email), created_at);
create index contact_messages_status_idx on public.contact_messages (status);

-- The public insert path goes: a direct REST insert skipped the honeypot and had no rate limit.
drop policy if exists "Anyone can send a contact message" on public.contact_messages;
drop policy if exists "Admins can read contact messages" on public.contact_messages;
revoke all on public.contact_messages from public, anon, authenticated;
grant select, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;

create policy "Admins read contact messages"
  on public.contact_messages for select to authenticated
  using (public.admin_session());

-- For GDPR requests. Not audited: the audit row would copy the sender's name and email into a
-- log kept for two years.
create policy "Admins delete contact messages"
  on public.contact_messages for delete to authenticated
  using (public.admin_session());

create trigger audit_contact_messages
  after update on public.contact_messages
  for each row execute function public.log_admin_change();

-- ---------------------------------------------------------------------------------------------
-- Internal notes
-- ---------------------------------------------------------------------------------------------

create table public.contact_message_notes (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.contact_messages (id) on delete cascade,
  author_id uuid references public.members (id) on delete set null,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index contact_message_notes_message_idx
  on public.contact_message_notes (message_id, created_at);

alter table public.contact_message_notes enable row level security;
revoke all on public.contact_message_notes from public, anon, authenticated;
grant select on public.contact_message_notes to authenticated;
grant all on public.contact_message_notes to service_role;

create policy "Admins read contact notes"
  on public.contact_message_notes for select to authenticated
  using (public.admin_session());

-- ---------------------------------------------------------------------------------------------
-- The salt for sender_key: made here, at apply time, so it is in no file. No role but the
-- owner can read it.
-- ---------------------------------------------------------------------------------------------

create table public.contact_rate_salt (
  id boolean primary key default true check (id),
  salt text not null
);
alter table public.contact_rate_salt enable row level security;
revoke all on public.contact_rate_salt from public, anon, authenticated, service_role;
insert into public.contact_rate_salt (salt)
values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

-- ---------------------------------------------------------------------------------------------
-- The form's one door
-- ---------------------------------------------------------------------------------------------

-- Raises `invalid_input` (22023) or `rate_limited` (P0001). A honeypot or too-fast submit
-- returns like a success and stores nothing, so a bot is not told it was caught.
create or replace function public.submit_contact_message(
  p_name text,
  p_email text,
  p_message text,
  p_topic text default 'other',
  p_locale text default 'nb',
  p_website text default '',
  p_elapsed_ms integer default null
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_name text := trim(coalesce(p_name, ''));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_message text := trim(coalesce(p_message, ''));
  v_topic text := coalesce(nullif(p_topic, ''), 'other');
  v_locale text := coalesce(nullif(p_locale, ''), 'nb');
  headers jsonb;
  ip text;
  v_key text;
begin
  if coalesce(p_website, '') <> '' or p_elapsed_ms is null or p_elapsed_ms < 3000 then
    return;
  end if;

  if char_length(v_name) not between 1 and 200
     or char_length(v_email) > 320
     or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or char_length(v_message) not between 1 and 2000
     or v_topic not in ('membership', 'event', 'partnership', 'other')
     or v_locale not in ('nb', 'en') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  -- PostgREST passes the request headers. Cloudflare sets cf-connecting-ip in front of
  -- Supabase; x-forwarded-for is the fallback. A forged header only dodges the per-sender
  -- limit, not the per-email and site-wide ones.
  headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  ip := nullif(trim(coalesce(
    headers ->> 'cf-connecting-ip',
    split_part(headers ->> 'x-forwarded-for', ',', 1),
    headers ->> 'x-real-ip',
    ''
  )), '');
  if ip is not null then
    select encode(sha256(convert_to(s.salt || '|' || ip || '|' || current_date::text, 'UTF8')), 'hex')
    into v_key
    from public.contact_rate_salt s;
  end if;

  if v_key is not null and (
       (select count(*) from public.contact_messages
        where sender_key = v_key and created_at > now() - interval '10 minutes') >= 3
    or (select count(*) from public.contact_messages
        where sender_key = v_key and created_at > now() - interval '1 day') >= 10
  ) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  if (select count(*) from public.contact_messages
      where lower(email) = v_email and created_at > now() - interval '1 day') >= 5
     or (select count(*) from public.contact_messages
         where created_at > now() - interval '1 day') >= 100 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.contact_messages
    (name, email, message, topic, locale, sender_user_id, sender_key)
  values
    (v_name, v_email, v_message, v_topic::public.contact_topic, v_locale, auth.uid(), v_key);
end;
$$;

revoke execute on function public.submit_contact_message(text, text, text, text, text, text, integer)
  from public;
grant execute on function public.submit_contact_message(text, text, text, text, text, text, integer)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- The board's actions
-- ---------------------------------------------------------------------------------------------

-- The acting board member's register row. Raises not_admin outside an aal2 admin session.
create or replace function public.contact_actor()
returns uuid
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  me uuid;
begin
  if not public.admin_session() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select id into me from public.members where supabase_id = auth.uid();
  return me;
end;
$$;

-- «Jeg tar den».
create or replace function public.contact_take(p_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  me uuid := public.contact_actor();
begin
  update public.contact_messages
  set status = 'in_progress', assigned_to = me, assigned_at = now(),
      done_at = null, done_by = null
  where id = p_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- «Gi til …»: only to an active admin.
create or replace function public.contact_assign(p_id uuid, p_member uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  perform public.contact_actor();
  if not exists (
    select 1 from public.members where id = p_member and is_admin and status = 'active'
  ) then
    raise exception 'not_board_member' using errcode = 'P0001';
  end if;
  update public.contact_messages
  set status = 'in_progress', assigned_to = p_member, assigned_at = now(),
      done_at = null, done_by = null
  where id = p_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- «Merk som ferdig», «Gjenåpne», «Spam», «Ikke spam».
create or replace function public.contact_set_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  me uuid := public.contact_actor();
begin
  if p_status = 'done' then
    update public.contact_messages
    set status = 'done', done_at = now(), done_by = me
    where id = p_id;
  elsif p_status = 'in_progress' then
    update public.contact_messages
    set status = 'in_progress', done_at = null, done_by = null,
        assigned_to = coalesce(assigned_to, me),
        assigned_at = case when assigned_to is null then now() else assigned_at end
    where id = p_id;
  elsif p_status = 'new' then
    update public.contact_messages
    set status = 'new', done_at = null, done_by = null, assigned_to = null, assigned_at = null
    where id = p_id;
  elsif p_status = 'spam' then
    update public.contact_messages
    set status = 'spam', done_at = now(), done_by = me
    where id = p_id;
  else
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.contact_add_note(p_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  me uuid := public.contact_actor();
  note_id uuid;
begin
  if char_length(trim(coalesce(p_body, ''))) not between 1 and 1000 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if not exists (select 1 from public.contact_messages where id = p_id) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  insert into public.contact_message_notes (message_id, author_id, body)
  values (p_id, me, trim(p_body))
  returning id into note_id;
  return note_id;
end;
$$;

revoke execute on function public.contact_actor() from public, anon, authenticated;
revoke execute on function public.contact_take(uuid) from public, anon;
revoke execute on function public.contact_assign(uuid, uuid) from public, anon;
revoke execute on function public.contact_set_status(uuid, text) from public, anon;
revoke execute on function public.contact_add_note(uuid, text) from public, anon;
grant execute on function public.contact_take(uuid) to authenticated, service_role;
grant execute on function public.contact_assign(uuid, uuid) to authenticated, service_role;
grant execute on function public.contact_set_status(uuid, text) to authenticated, service_role;
grant execute on function public.contact_add_note(uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- Retention: as in 20261122060000_gdpr_export_and_erasure.sql, plus spam after 30 days.
-- ---------------------------------------------------------------------------------------------

create or replace function public.run_retention()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  applications integer;
  contact integer;
  spam integer;
  erasures integer;
  audit integer;
  lapsed integer := 0;
  failed integer := 0;
  logins uuid[] := '{}';
  login uuid;
  m uuid;
begin
  if not public.admin_session() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  applications := public.purge_expired_applications();

  delete from public.contact_messages where created_at < now() - interval '12 months';
  get diagnostics contact = row_count;

  delete from public.contact_messages
  where status = 'spam' and coalesce(done_at, created_at) < now() - interval '30 days';
  get diagnostics spam = row_count;

  delete from public.erasure_log where at < now() - interval '1 year';
  get diagnostics erasures = row_count;

  delete from public.admin_audit_log where at < now() - interval '2 years';
  get diagnostics audit = row_count;

  for m in
    select id from public.members
    where status = 'disabled' and disabled_at < now() - interval '24 months'
  loop
    begin
      login := public.erase_member(m, 'retention');
      lapsed := lapsed + 1;
      if login is not null then
        logins := logins || login;
      end if;
    exception when others then
      failed := failed + 1;
      raise warning 'run_retention: erasing a lapsed member failed: %', sqlerrm;
    end;
  end loop;

  return jsonb_build_object(
    'applications', applications,
    'contactMessages', contact + spam,
    'erasureLog', erasures,
    'auditLog', audit,
    'lapsedMembers', lapsed,
    'lapsedFailed', failed,
    'erasedLogins', to_jsonb(logins)
  );
end;
$$;

revoke execute on function public.run_retention() from public, anon;
grant execute on function public.run_retention() to authenticated, service_role;
