-- Spillbordet: game tables on an event's floor (docs/plans/phase-7-spillbordet.md).
--
-- A table is one game at one event (or one festival day). Members pick the game from the
-- club's Brettspill list, which puts its table on the floor next to the always-present
-- «Åpen for alt» table, and sit at as many tables as they like. No time, no host, no seat
-- limit, no waiting list.
--
-- Members only. Reads go through the game_table_floor view, which masks hidden members the
-- same way event_attendees does. Writes go through the security definer functions below;
-- no API role can insert, update or delete these tables directly. No table row carries the
-- id of the member who proposed it, and other members' seat rows are not readable, so a
-- hidden member's account id cannot be read around the view. Realtime listens to
-- game_floor_versions, which holds an event id and a number and nothing personal.
--
-- Not tied to event_windows (phase 7 WP1, not built): event ids are Sanity ids checked by
-- length only, like event_participants. Retention: run_retention() removes tables 90 days
-- after they were created.

create table public.game_tables (
  id uuid primary key default gen_random_uuid(),
  event_id text not null check (char_length(event_id) between 1 and 200),
  -- A festival day key; '' for an event with one day.
  scope_id text not null default '' check (char_length(scope_id) <= 100),
  kind text not null check (kind in ('open', 'game')),
  -- The Sanity `game` _id; null only for «Åpen for alt».
  game_id text check (char_length(game_id) between 1 and 200),
  -- A snapshot for the board's list. Shown as text, never as HTML.
  game_title text check (char_length(game_title) between 1 and 80),
  created_at timestamptz not null default now(),
  check ((kind = 'open') = (game_id is null)),
  check (kind = 'open' or game_title is not null)
);

-- One table per game per event day, and one «Åpen for alt».
create unique index game_tables_one_per_game
  on public.game_tables (event_id, scope_id, coalesce(game_id, ''));
create index game_tables_created_idx on public.game_tables (created_at);

create table public.game_table_seats (
  table_id uuid not null references public.game_tables (id) on delete cascade,
  supabase_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (table_id, supabase_id)
);
create index game_table_seats_member_idx on public.game_table_seats (supabase_id);

-- Who put which game on the floor: for the per-member cap only. Never shown.
create table public.game_table_suggestions (
  event_id text not null,
  supabase_id uuid not null references auth.users (id) on delete cascade,
  game_id text not null,
  created_at timestamptz not null default now(),
  primary key (event_id, supabase_id, game_id)
);

-- The Realtime signal: one row per event, bumped whenever its floor changes.
create table public.game_floor_versions (
  event_id text primary key,
  version bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.game_tables enable row level security;
alter table public.game_table_seats enable row level security;
alter table public.game_table_suggestions enable row level security;
alter table public.game_floor_versions enable row level security;

revoke all on public.game_tables, public.game_table_seats, public.game_table_suggestions,
  public.game_floor_versions from public, anon, authenticated;
grant select on public.game_table_seats, public.game_floor_versions to authenticated;
grant all on public.game_tables, public.game_table_seats, public.game_table_suggestions,
  public.game_floor_versions to service_role;

-- game_tables and game_table_suggestions: no policy and no grant for members. The view and the
-- functions are the only way in.
create policy "Members read their own seats"
  on public.game_table_seats for select to authenticated
  using (supabase_id = (select auth.uid()) and public.member_is_active());
create policy "Admins read all seats"
  on public.game_table_seats for select to authenticated
  using (public.admin_session());
create policy "Members read floor versions"
  on public.game_floor_versions for select to authenticated
  using (public.member_is_active() or public.admin_session());

-- ---------------------------------------------------------------------------------------------
-- Triggers: bump the version; a game table with nobody left at it leaves the floor.
-- ---------------------------------------------------------------------------------------------

create or replace function public.game_floor_bump(p_event_id text)
returns void
language sql
security definer
set search_path to 'public'
as $$
  insert into public.game_floor_versions (event_id, version, updated_at)
  values (p_event_id, 1, now())
  on conflict (event_id) do update
    set version = public.game_floor_versions.version + 1, updated_at = now();
$$;

create or replace function public.game_tables_changed()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  perform public.game_floor_bump(coalesce(new.event_id, old.event_id));
  return null;
end;
$$;

create trigger game_tables_changed
  after insert or delete on public.game_tables
  for each row execute function public.game_tables_changed();

create or replace function public.game_table_seats_changed()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  t public.game_tables;
begin
  -- Locked, so that the last two members leaving at once cannot both see the other still
  -- seated and both leave an empty table behind: the second waits here, and its next
  -- statement sees the first one's departure.
  select * into t from public.game_tables where id = coalesce(new.table_id, old.table_id)
  for update;
  if not found then
    -- The table itself is being deleted; its own trigger bumps the version.
    return null;
  end if;
  if tg_op = 'DELETE' and t.kind = 'game'
     and not exists (select 1 from public.game_table_seats s where s.table_id = t.id) then
    delete from public.game_tables where id = t.id;
  else
    perform public.game_floor_bump(t.event_id);
  end if;
  return null;
end;
$$;

create trigger game_table_seats_changed
  after insert or delete on public.game_table_seats
  for each row execute function public.game_table_seats_changed();

-- Leaving the event takes you away from its tables (phase 7 decision 14).
create or replace function public.event_participants_left()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  delete from public.game_table_seats s
  using public.game_tables t
  where s.table_id = t.id and t.event_id = old.event_id and s.supabase_id = old.supabase_id;
  return null;
end;
$$;

create trigger event_participants_left
  after delete on public.event_participants
  for each row execute function public.event_participants_left();

revoke execute on function public.game_floor_bump(text) from public, anon, authenticated;
revoke execute on function public.game_tables_changed() from public, anon, authenticated;
revoke execute on function public.game_table_seats_changed() from public, anon, authenticated;
revoke execute on function public.event_participants_left() from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- The floor, as members see it
-- ---------------------------------------------------------------------------------------------

-- Runs as its owner (security_invoker = false), like event_attendees: members cannot read each
-- other's seats, and this exposes display columns only, to active members only, with hidden
-- members masked. Accepted Supabase advisor 0010 for the same reason as event_attendees.
-- Disabled members' seats are left out. Filter by event_id.
create view public.game_table_floor with (security_invoker = false) as
  select t.id,
         t.event_id,
         t.scope_id,
         t.kind,
         t.game_id,
         t.game_title,
         t.created_at,
         count(s.supabase_id)::int as seat_count,
         coalesce(bool_or(s.supabase_id = (select auth.uid())), false) as me_seated,
         coalesce(
           jsonb_agg(
             jsonb_build_object(
               'supabase_id', case when v.visible then s.supabase_id end,
               'name', case when v.visible then p.name end,
               'surname', case when v.visible then p.surname end,
               'photo_url', case when v.visible then p.photo_url end,
               'me', s.supabase_id = (select auth.uid()),
               'hidden', not v.visible
             ) order by s.created_at
           ) filter (where s.supabase_id is not null),
           '[]'::jsonb
         ) as seats
  from public.game_tables t
  left join (
    public.game_table_seats s
    join public.members m on m.supabase_id = s.supabase_id and m.status = 'active'
    join public.profiles p on p.supabase_id = s.supabase_id
  ) on s.table_id = t.id
  left join lateral (
    select p.show_in_attendee_lists
           or s.supabase_id = (select auth.uid())
           or public.admin_session() as visible
  ) v on true
  where public.member_is_active() or public.admin_session()
  group by t.id;

revoke all on public.game_table_floor from public, anon, authenticated;
grant select on public.game_table_floor to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- Actions. Errors: not_member (42501), invalid_input (22023), not_found (P0002),
-- too_many_tables and too_many_seats (P0001).
-- ---------------------------------------------------------------------------------------------

-- Sits the caller at a table under the per-member cap, and (p_sign_up) signs them up for the
-- event. The caller holds the per-member lock.
create or replace function public.game_table_sit(p_table public.game_tables, p_sign_up boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  uid uuid := auth.uid();
begin
  if not exists (
    select 1 from public.game_table_seats where table_id = p_table.id and supabase_id = uid
  ) then
    if (
      select count(*) from public.game_table_seats s
      join public.game_tables t on t.id = s.table_id
      where t.event_id = p_table.event_id and s.supabase_id = uid
    ) >= 15 then
      raise exception 'too_many_seats' using errcode = 'P0001';
    end if;
    insert into public.game_table_seats (table_id, supabase_id) values (p_table.id, uid);
  end if;
  if p_sign_up then
    insert into public.event_participants (event_id, supabase_id)
    values (p_table.event_id, uid)
    on conflict (event_id, supabase_id) do nothing;
  end if;
end;
$$;

revoke execute on function public.game_table_sit(public.game_tables, boolean)
  from public, anon, authenticated;

create or replace function public.game_table_check_ids(p_event_id text, p_scope_id text)
returns void
language plpgsql
immutable
set search_path to 'public'
as $$
begin
  if p_event_id is null or char_length(p_event_id) not between 1 and 200
     or p_scope_id is null or char_length(p_scope_id) > 100 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.game_table_check_ids(text, text) from public, anon, authenticated;

-- «Foreslå et spill»: puts the game's table on the floor (or finds the one already there) and
-- sits the caller at it. Returns the table id.
create or replace function public.game_table_suggest(
  p_event_id text,
  p_scope_id text,
  p_game_id text,
  p_game_title text,
  p_sign_up boolean default false
)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  uid uuid := auth.uid();
  title text := btrim(p_game_title);
  t public.game_tables;
begin
  if not public.member_is_active() then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform public.game_table_check_ids(p_event_id, p_scope_id);
  if p_game_id is null or char_length(p_game_id) not between 1 and 200
     or title is null or char_length(title) not between 1 and 80 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('tables:' || uid::text));

  -- `for share`: a table its last member is leaving right now is gone after the wait.
  select * into t from public.game_tables
  where event_id = p_event_id and scope_id = p_scope_id and game_id = p_game_id
  for share;

  if not found then
    if not exists (
      select 1 from public.game_table_suggestions
      where event_id = p_event_id and supabase_id = uid and game_id = p_game_id
    ) and (
      select count(*) from public.game_table_suggestions
      where event_id = p_event_id and supabase_id = uid
    ) >= 5 then
      raise exception 'too_many_tables' using errcode = 'P0001';
    end if;

    insert into public.game_tables (event_id, scope_id, kind, game_id, game_title)
    values (p_event_id, p_scope_id, 'game', p_game_id, title)
    on conflict do nothing
    returning * into t;
    if t.id is null then
      -- Someone else put the same game on the floor a moment ago.
      select * into t from public.game_tables
      where event_id = p_event_id and scope_id = p_scope_id and game_id = p_game_id;
    else
      insert into public.game_table_suggestions (event_id, supabase_id, game_id)
      values (p_event_id, uid, p_game_id)
      on conflict do nothing;
    end if;
  end if;

  perform public.game_table_sit(t, coalesce(p_sign_up, false));
  return t.id;
end;
$$;

-- «Sett deg» at a table already on the floor.
create or replace function public.game_table_join(p_table_id uuid, p_sign_up boolean default false)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  t public.game_tables;
begin
  if not public.member_is_active() then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('tables:' || auth.uid()::text));
  select * into t from public.game_tables where id = p_table_id for share;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform public.game_table_sit(t, coalesce(p_sign_up, false));
end;
$$;

-- «Sett deg» at «Åpen for alt», which is made on its first seat. Returns its id.
create or replace function public.game_table_join_open(
  p_event_id text,
  p_scope_id text,
  p_sign_up boolean default false
)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  t public.game_tables;
begin
  if not public.member_is_active() then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform public.game_table_check_ids(p_event_id, p_scope_id);
  perform pg_advisory_xact_lock(hashtext('tables:' || auth.uid()::text));

  insert into public.game_tables (event_id, scope_id, kind)
  values (p_event_id, p_scope_id, 'open')
  on conflict do nothing;
  select * into t from public.game_tables
  where event_id = p_event_id and scope_id = p_scope_id and kind = 'open';

  perform public.game_table_sit(t, coalesce(p_sign_up, false));
  return t.id;
end;
$$;

-- «Reis deg». A game table nobody sits at any more leaves the floor (trigger above).
create or replace function public.game_table_leave(p_table_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not public.member_is_active() then
    raise exception 'not_member' using errcode = '42501';
  end if;
  delete from public.game_table_seats
  where table_id = p_table_id and supabase_id = auth.uid();
end;
$$;

-- The board takes a game off the floor (a wrong or joke title). Audited.
create or replace function public.game_table_admin_remove(p_table_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  t public.game_tables;
begin
  if not public.admin_session() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  delete from public.game_tables where id = p_table_id and kind = 'game' returning * into t;
  if t.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  insert into public.admin_audit_log (table_name, row_id, action, old, new)
  values ('game_tables', t.id::text, 'DELETE',
          jsonb_build_object('event_id', t.event_id, 'game_id', t.game_id, 'game_title', t.game_title),
          null);
end;
$$;

-- The board removes one member from a table. Audited.
create or replace function public.game_table_admin_remove_seat(p_table_id uuid, p_supabase_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  t public.game_tables;
begin
  if not public.admin_session() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select * into t from public.game_tables where id = p_table_id;
  delete from public.game_table_seats where table_id = p_table_id and supabase_id = p_supabase_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  insert into public.admin_audit_log (table_name, row_id, action, old, new)
  values ('game_table_seats', p_table_id::text, 'DELETE',
          jsonb_build_object('event_id', t.event_id, 'game_title', t.game_title,
                             'supabase_id', p_supabase_id),
          null);
end;
$$;

revoke execute on function public.game_table_suggest(text, text, text, text, boolean) from public, anon;
revoke execute on function public.game_table_join(uuid, boolean) from public, anon;
revoke execute on function public.game_table_join_open(text, text, boolean) from public, anon;
revoke execute on function public.game_table_leave(uuid) from public, anon;
revoke execute on function public.game_table_admin_remove(uuid) from public, anon;
revoke execute on function public.game_table_admin_remove_seat(uuid, uuid) from public, anon;
grant execute on function public.game_table_suggest(text, text, text, text, boolean) to authenticated, service_role;
grant execute on function public.game_table_join(uuid, boolean) to authenticated, service_role;
grant execute on function public.game_table_join_open(text, text, boolean) to authenticated, service_role;
grant execute on function public.game_table_leave(uuid) to authenticated, service_role;
grant execute on function public.game_table_admin_remove(uuid) to authenticated, service_role;
grant execute on function public.game_table_admin_remove_seat(uuid, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- Realtime: members listen to game_floor_versions. The publication exists on Supabase only.
-- ---------------------------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.game_floor_versions;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- GDPR (gdpr.md): export, retention. Erasure needs nothing new: seats and suggestions cascade
-- from auth.users, which erase_member() deletes.
-- ---------------------------------------------------------------------------------------------

-- The export gains where you sit and the games you suggested. The old body is kept under a new name and wrapped, so the
-- long function is not copied here.
alter function public.member_data_export(uuid) rename to member_data_export_base;

create or replace function public.member_data_export(p_member uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  doc jsonb := public.member_data_export_base(p_member);
begin
  return doc || jsonb_build_object(
    'gameTableSeats', coalesce((
      select jsonb_agg(jsonb_build_object(
               'eventId', t.event_id, 'day', nullif(t.scope_id, ''),
               'game', coalesce(t.game_title, 'Åpen for alt'), 'createdAt', s.created_at
             ) order by s.created_at)
      from public.members m
      join public.game_table_seats s on s.supabase_id = m.supabase_id
      join public.game_tables t on t.id = s.table_id
      where m.id = p_member
    ), '[]'::jsonb),
    -- Games you put on a floor, kept for the per-event cap even after you stood up.
    'gameSuggestions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'eventId', g.event_id, 'gameId', g.game_id, 'createdAt', g.created_at
             ) order by g.created_at)
      from public.members m
      join public.game_table_suggestions g on g.supabase_id = m.supabase_id
      where m.id = p_member
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.member_data_export_base(uuid) from public, anon, authenticated;
revoke execute on function public.member_data_export(uuid) from public, anon, authenticated;

-- Retention: as in 20261201130000_contact_inbox.sql, plus game tables 90 days after they were
-- made (and so their seats), suggestions with them, and floor versions nobody needs.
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
  tables integer;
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

  delete from public.game_tables where created_at < now() - interval '90 days';
  get diagnostics tables = row_count;
  delete from public.game_table_suggestions where created_at < now() - interval '90 days';
  delete from public.game_floor_versions where updated_at < now() - interval '90 days';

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
    'gameTables', tables,
    'lapsedMembers', lapsed,
    'lapsedFailed', failed,
    'erasedLogins', to_jsonb(logins)
  );
end;
$$;

revoke execute on function public.run_retention() from public, anon;
grant execute on function public.run_retention() to authenticated, service_role;
