-- Push notifications (phase 5, part B): who is subscribed, what each person wants, and the queue
-- of notifications waiting to be sent. Plan: docs/plans/phase-5-pwa-notifications.md.
--
-- The tables are written by the Edge Functions (service role) and by database triggers below;
-- the browser only reads its own rows, flips its own preferences and removes its own devices.
-- No personal data goes into a notification: the queue holds a kind and ids, the function fills
-- in the wording, and admin texts never name a person.
--
-- Sending is kicked straight away by `pg_net` and backed up by a one-minute `pg_cron` job. Both
-- extensions are enabled here only where the server offers them (production does; the plain
-- Postgres the "Database tests" job uses does not), and every call to them is guarded, so a
-- missing extension means "no push", never a failed sign-up.

-- ---------------------------------------------------------------------------------------------
-- Extensions, where available
-- ---------------------------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
  end if;
exception when others then
  raise notice 'push: extensions not enabled (%)', sqlerrm;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

-- One row per browser or phone that said yes. `push-subscribe` is the only writer: it checks the
-- address is a known push service (so the sender can never be pointed at an arbitrary host) and
-- that the session passed the second factor.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  supabase_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default now(),
  last_success_at timestamptz,
  failure_count integer not null default 0
);
create index push_subscriptions_user_idx on public.push_subscriptions (supabase_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant all on public.push_subscriptions to service_role;

-- The keys (`p256dh`, `auth`) let whoever holds them push to that device, so they are never
-- readable by the member either: only the columns that describe the device are granted.
-- The address alone is no use without the keys, so the member may see it: the page needs it to
-- tell which of the listed devices is this one.
grant select (id, supabase_id, endpoint, user_agent, created_at) on public.push_subscriptions to authenticated;
grant delete on public.push_subscriptions to authenticated;

create policy "Own subscriptions: read" on public.push_subscriptions
  for select to authenticated using (supabase_id = (select auth.uid()));
create policy "Own subscriptions: remove" on public.push_subscriptions
  for delete to authenticated using (supabase_id = (select auth.uid()));

-- What each person wants. A missing key means "the default for that kind" (the function knows).
create table public.notification_preferences (
  supabase_id uuid primary key references auth.users (id) on delete cascade,
  categories jsonb not null default '{}'::jsonb
    check (jsonb_typeof(categories) = 'object' and pg_column_size(categories) < 2000),
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from public, anon, authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
grant all on public.notification_preferences to service_role;

create policy "Own preferences: read" on public.notification_preferences
  for select to authenticated using (supabase_id = (select auth.uid()));
create policy "Own preferences: write" on public.notification_preferences
  for insert to authenticated with check (supabase_id = (select auth.uid()));
create policy "Own preferences: change" on public.notification_preferences
  for update to authenticated
  using (supabase_id = (select auth.uid())) with check (supabase_id = (select auth.uid()));

-- The queue. No policies and no grants: only the service role and the triggers below touch it.
create table public.notification_outbox (
  id bigint generated always as identity primary key,
  kind text not null check (kind in (
    'admin_new_registration', 'admin_new_member', 'admin_contact_message', 'test'
  )),
  audience text not null check (audience in ('member', 'admins')),
  supabase_id uuid references auth.users (id) on delete cascade,
  params jsonb not null default '{}'::jsonb check (pg_column_size(params) < 1000),
  url text not null check (url ~ '^/' and url !~ '^//' and char_length(url) <= 300),
  not_before timestamptz not null default now(),
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);
create index notification_outbox_due_idx on public.notification_outbox (status, not_before);
alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from public, anon, authenticated;
grant all on public.notification_outbox to service_role;

-- A person asking to be told about their own sign-up queue is the only member-audience row we
-- write from the browser side, and that goes through the `push-test` function, not this table.

-- The same gate every other table has: someone who has set up a second factor gets nothing from
-- a session that has not passed it.
do $$
declare
  t text;
begin
  foreach t in array array['push_subscriptions', 'notification_preferences'] loop
    execute format(
      'create policy "Second factor first when one is set up" on public.%I '
      'as restrictive for all to authenticated '
      'using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Queueing and kicking the sender
-- ---------------------------------------------------------------------------------------------

-- Ask the sender to run now. Never raises: a missing extension, a paused function or a network
-- error must not fail the sign-up, message or registration that caused the notification.
create or replace function public.push_kick()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if to_regnamespace('net') is not null then
    execute $q$
      select net.http_post(
        url := 'https://ifdxcpntwugfggcripkw.supabase.co/functions/v1/push-send',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb,
        timeout_milliseconds := 2000
      )
    $q$;
  end if;
exception when others then
  null;
end;
$$;
revoke execute on function public.push_kick() from public, anon, authenticated;

create or replace function public.queue_admin_notification()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if tg_table_name = 'event_participants' then
    insert into public.notification_outbox (kind, audience, params, url)
    values ('admin_new_registration', 'admins', jsonb_build_object('eventId', new.event_id),
            '/styreportal');
  elsif tg_table_name = 'members' then
    insert into public.notification_outbox (kind, audience, url)
    values ('admin_new_member', 'admins', '/styreportal/medlemmer');
  elsif tg_table_name = 'contact_messages' then
    insert into public.notification_outbox (kind, audience, url)
    values ('admin_contact_message', 'admins', '/styreportal/meldinger');
  end if;
  perform public.push_kick();
  return null;
exception when others then
  -- A failed notification must never fail the action behind it.
  return null;
end;
$$;
revoke execute on function public.queue_admin_notification() from public, anon, authenticated;

create trigger queue_notification_event_participants
  after insert on public.event_participants
  for each row execute function public.queue_admin_notification();
create trigger queue_notification_members
  after insert on public.members
  for each row execute function public.queue_admin_notification();
create trigger queue_notification_contact_messages
  after insert on public.contact_messages
  for each row execute function public.queue_admin_notification();

-- ---------------------------------------------------------------------------------------------
-- The one-minute backstop (and the 08:00 release of anything held for quiet hours)
-- ---------------------------------------------------------------------------------------------
do $$
begin
  if to_regnamespace('cron') is not null then
    perform cron.schedule(
      'push-send',
      '* * * * *',
      $job$select public.push_kick()$job$
    );
  end if;
exception when others then
  raise notice 'push: cron job not scheduled (%)', sqlerrm;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- The member's own copy of their data (right of access) lists their devices and preferences.
-- ---------------------------------------------------------------------------------------------
alter function public.member_data_export(uuid) rename to member_data_export_before_push;

create function public.member_data_export(p_member uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  base jsonb;
  uid uuid;
begin
  base := public.member_data_export_before_push(p_member);
  select supabase_id into uid from public.members where id = p_member;
  return base || jsonb_build_object(
    'notifications', jsonb_build_object(
      'preferences', (select n.categories from public.notification_preferences n where n.supabase_id = uid),
      'devices', coalesce((
        select jsonb_agg(jsonb_build_object('userAgent', s.user_agent, 'createdAt', s.created_at)
                         order by s.created_at)
        from public.push_subscriptions s where s.supabase_id = uid
      ), '[]'::jsonb)
    )
  );
end;
$$;
revoke execute on function public.member_data_export(uuid) from public, anon, authenticated;
revoke execute on function public.member_data_export_before_push(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- The sender's claim: hand out due rows to one run at a time. A run that crashed after claiming
-- leaves rows in `sending`; they are handed out again after five minutes. Rows older than 30
-- days are removed here, so the queue never keeps anything long.
-- ---------------------------------------------------------------------------------------------
create or replace function public.push_claim_outbox(p_limit integer default 50)
returns setof public.notification_outbox
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  delete from public.notification_outbox where created_at < now() - interval '30 days';
  return query
  update public.notification_outbox o
  set status = 'sending', claimed_at = now(), attempts = o.attempts + 1
  where o.id in (
    select q.id from public.notification_outbox q
    where (q.status = 'pending' and q.not_before <= now())
       or (q.status = 'sending' and q.claimed_at < now() - interval '5 minutes')
    order by q.id
    limit greatest(1, least(p_limit, 200))
    for update skip locked
  )
  returning o.*;
end;
$$;
revoke execute on function public.push_claim_outbox(integer) from public, anon, authenticated;
grant execute on function public.push_claim_outbox(integer) to service_role;
