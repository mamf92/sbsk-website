-- Spillbordet (docs/plans/phase-7-spillbordet.md): members only, one table per game,
-- «Åpen for alt», hidden members masked, caps, the empty-table rule, GDPR.
begin;
\ir helpers/auth.sql
select plan(39);
select tests.seed();

-- ---------------------------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------------------------
select tests.as_anon();
select throws_ok($$select public.game_table_suggest('evt-1', '', 'game-catan', 'Catan')$$,
  '42501', null, 'anon cannot suggest a game');
select throws_ok($$select count(*) from public.game_table_floor$$,
  '42501', null, 'anon cannot read the floor');

select tests.authenticate_as('disabled@example.no');
select throws_ok($$select public.game_table_suggest('evt-1', '', 'game-catan', 'Catan')$$,
  '42501', 'not_member', 'a disabled member cannot suggest a game');
select throws_ok($$select public.game_table_join_open('evt-1', '')$$,
  '42501', 'not_member', 'a disabled member cannot sit at «Åpen for alt»');

select tests.authenticate_as('a@example.no');
select throws_ok($$insert into public.game_tables (event_id, kind) values ('evt-1', 'open')$$,
  '42501', null, 'a member cannot insert a table directly');
select throws_ok($$select count(*) from public.game_tables$$,
  '42501', null, 'a member cannot read the tables directly');
select throws_ok(
  format($$insert into public.game_table_seats (table_id, supabase_id) values (gen_random_uuid(), %L)$$, auth.uid()),
  '42501', null, 'a member cannot insert a seat directly');
select throws_ok($$select public.game_table_suggest('evt-1', '', 'game-catan', repeat('x', 81))$$,
  '22023', 'invalid_input', 'a title over 80 characters is refused');
select throws_ok($$select public.game_table_suggest('', '', 'game-catan', 'Catan')$$,
  '22023', 'invalid_input', 'an empty event id is refused');

-- ---------------------------------------------------------------------------------------------
-- Suggesting, joining, one table per game
-- ---------------------------------------------------------------------------------------------
select lives_ok($$select public.game_table_suggest('evt-1', '', 'game-catan', 'Catan', true)$$,
  'Anna suggests Catan');
select is((select count(*)::int from public.event_participants where event_id = 'evt-1'), 1,
  'suggesting with sign-up signs Anna up for the event');
select lives_ok($$select public.game_table_join_open('evt-1', '')$$, 'Anna sits at «Åpen for alt»');

select tests.authenticate_as('b@example.no');
update public.profiles set show_in_attendee_lists = false where supabase_id = auth.uid();
select is(
  public.game_table_suggest('evt-1', '', 'game-catan', 'Catan'),
  (select id from public.game_table_floor where game_id = 'game-catan'),
  'suggesting a game already on the floor seats you at that table'
);
select is((select count(*)::int from public.game_table_floor where event_id = 'evt-1'), 2,
  'the floor has Catan and «Åpen for alt», no duplicate');
select is((select seat_count from public.game_table_floor where game_id = 'game-catan'), 2,
  'two members sit at Catan');
select is((select count(*)::int from public.event_participants where event_id = 'evt-1'), 0,
  'without sign-up Bjørn is not signed up');
select lives_ok(
  format($$select public.game_table_join(%L)$$,
    (select id from public.game_table_floor where kind = 'open' and event_id = 'evt-1')),
  'Bjørn joins «Åpen for alt» by id');
select lives_ok(
  format($$select public.game_table_join(%L)$$,
    (select id from public.game_table_floor where kind = 'open' and event_id = 'evt-1')),
  'joining twice is harmless');
select is((select seat_count from public.game_table_floor where kind = 'open' and event_id = 'evt-1'), 2,
  'and does not add a second seat');

-- ---------------------------------------------------------------------------------------------
-- Hidden members
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('a@example.no');
select results_eq(
  $$select s ->> 'name', (s ->> 'hidden')::boolean, s ->> 'supabase_id' is null
    from public.game_table_floor f, jsonb_array_elements(f.seats) s
    where f.game_id = 'game-catan' order by s ->> 'hidden'$$,
  $$values ('Anna'::text, false, false), (null::text, true, true)$$,
  'Anna sees Bjørn as a hidden seat with no name or id'
);
select is((select me_seated from public.game_table_floor where game_id = 'game-catan'), true,
  'me_seated is true for the caller');
select is((select count(*)::int from public.game_table_seats), 2,
  'a member reads only their own seat rows');

select tests.authenticate_as('b@example.no');
select is(
  (select s ->> 'name' from public.game_table_floor f, jsonb_array_elements(f.seats) s
   where f.game_id = 'game-catan' and (s ->> 'me')::boolean),
  'Bjørn', 'a hidden member sees their own name');

select tests.authenticate_as('admin@example.no', 'aal2');
select is(
  (select count(*)::int from public.game_table_floor f, jsonb_array_elements(f.seats) s
   where f.game_id = 'game-catan' and not (s ->> 'hidden')::boolean),
  2, 'the board sees every name');

-- ---------------------------------------------------------------------------------------------
-- Leaving; the empty-table rule; leaving the event
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('b@example.no');
select lives_ok(
  format($$select public.game_table_leave(%L)$$, (select id from public.game_table_floor where game_id = 'game-catan')),
  'Bjørn stands up from Catan');
select tests.authenticate_as('a@example.no');
select public.game_table_leave((select id from public.game_table_floor where game_id = 'game-catan'));
select is((select count(*)::int from public.game_table_floor where game_id = 'game-catan'), 0,
  'a game table with nobody at it leaves the floor');
select tests.authenticate_as('b@example.no');
select public.game_table_leave((select id from public.game_table_floor where kind = 'open' and event_id = 'evt-1'));
select tests.authenticate_as('a@example.no');
select public.game_table_leave((select id from public.game_table_floor where kind = 'open' and event_id = 'evt-1'));
select is((select count(*)::int from public.game_table_floor where kind = 'open' and event_id = 'evt-1'), 1,
  '«Åpen for alt» stays when empty');

select public.game_table_suggest('evt-1', '', 'game-azul', 'Azul');
delete from public.event_participants where event_id = 'evt-1' and supabase_id = auth.uid();
select is((select count(*)::int from public.game_table_floor where game_id = 'game-azul'), 0,
  'leaving the event takes you away from its tables');

-- ---------------------------------------------------------------------------------------------
-- Caps
-- ---------------------------------------------------------------------------------------------
select public.game_table_suggest('evt-2', '', 'g' || i, 'Spill ' || i) from generate_series(1, 5) i;
select throws_ok($$select public.game_table_suggest('evt-2', '', 'g6', 'Spill 6')$$,
  'P0001', 'too_many_tables', 'a sixth new game from one member is refused');
select lives_ok($$select public.game_table_suggest('evt-2', '', 'g1', 'Spill 1')$$,
  'suggesting one of your own games again is fine');
select tests.authenticate_as('b@example.no');
select public.game_table_suggest('evt-3', '', 'h' || i, 'Spill ' || i) from generate_series(1, 5) i;
select tests.authenticate_as('admin@example.no');
select public.game_table_suggest('evt-3', '', 'j' || i, 'Spill ' || i) from generate_series(1, 5) i;
select tests.authenticate_as('a@example.no');
-- 5 own games, «Åpen for alt», 5 of Bjørn's and 4 of Ada's: 15 seats.
select public.game_table_suggest('evt-3', '', 'i' || i, 'Spill ' || i) from generate_series(1, 5) i;
select public.game_table_join_open('evt-3', '');
select public.game_table_suggest('evt-3', '', 'h' || i, 'Spill ' || i) from generate_series(1, 5) i;
select public.game_table_suggest('evt-3', '', 'j' || i, 'Spill ' || i) from generate_series(1, 4) i;
select throws_ok(
  format($$select public.game_table_join(%L)$$,
    (select id from public.game_table_floor where event_id = 'evt-3' and game_id = 'j5')),
  'P0001', 'too_many_seats', 'a sixteenth seat at one event is refused');

-- ---------------------------------------------------------------------------------------------
-- The board
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('a@example.no');
select throws_ok(
  format($$select public.game_table_admin_remove(%L)$$, (select id from public.game_table_floor where game_id = 'g1')),
  '42501', 'not_admin', 'a member cannot remove a table');
select tests.authenticate_as('admin@example.no', 'aal1');
select throws_ok(
  format($$select public.game_table_admin_remove(%L)$$, (select id from public.game_table_floor where game_id = 'g1')),
  '42501', 'not_admin', 'an admin at aal1 cannot remove a table');
select tests.authenticate_as('admin@example.no', 'aal2');
select lives_ok(
  format($$select public.game_table_admin_remove(%L)$$, (select id from public.game_table_floor where game_id = 'g1')),
  'an admin at aal2 removes a table');
select is((select count(*)::int from public.admin_audit_log where table_name = 'game_tables'), 1,
  'the removal is in the audit log');

-- ---------------------------------------------------------------------------------------------
-- Realtime signal and GDPR
-- ---------------------------------------------------------------------------------------------
select tests.authenticate_as('a@example.no');
select ok((select version from public.game_floor_versions where event_id = 'evt-2') > 0,
  'a member reads the floor version');

select tests.as_owner();
select is(
  jsonb_array_length(public.member_data_export(tests.member_id('a@example.no')) -> 'gameTableSeats'),
  (select count(*)::int from public.game_table_seats where supabase_id = tests.user_id('a@example.no')),
  'the export lists every seat');
select is(
  jsonb_array_length(public.member_data_export(tests.member_id('a@example.no')) -> 'gameSuggestions'),
  (select count(*)::int from public.game_table_suggestions where supabase_id = tests.user_id('a@example.no')),
  'the export lists every suggestion');
select public.erase_member(tests.member_id('a@example.no'), 'retention');
select is(
  (select count(*)::int from public.game_table_seats s where not exists (select 1 from auth.users u where u.id = s.supabase_id))
  + (select count(*)::int from public.game_table_suggestions g where not exists (select 1 from auth.users u where u.id = g.supabase_id)),
  0, 'an erased member leaves no seats or suggestions');

select * from finish();
rollback;
