# Phase 7 update — Spillbordet: game tables as a floor

Status: decided 2026-12-10, building. T0 done (17 games in Sanity, 10 Dec). T1 is migration
`20261211000000_game_tables.sql`. Changes the game-table part of
`phase-7-event-community.md` after Martin's idea of 2026-12-10. Where this file and the phase 7
plan disagree, this file wins. Everything in the phase 7 plan that this file does not mention
stays as it was (`event_windows`, the `community` field, the security rules, GDPR rule).

Mockups (not committed, project files `spillbordet-plan/`):

- `spillbordet-sok-desktop-light.png` / `-dark`, `spillbordet-sok-mobile-light.png` / `-dark`:
  the search open with "ca" typed.
- `spillbordet-nytt-bord-desktop-light.png`: right after picking Cascadia.
- `spillbordet-firkantet-desktop-light.png`: the same floor with square tables.
- `mockup/spillbordet.html`: the source. Query flags `?dark`, `?mobile`, `?square`, `?nolist`.

---

## 1. What Martin asked for

> Could the game tables be a pick from a list the club already added to their boardgames. […]
> the game picture (round/square) can become the "table" […] members can suggest a game to
> play, or join in on the game they want, or an up for anything table […] a search bar with,
> suggest a game to play placeholder with autocomplete from our current list from boardgames
> with a picture on the left and the name of the game […] When clicked it will land on the
> floor together with the always there up for anything table. Clicking a table places your
> badge/profile picture by the table. You can join in on multiple games. In this way you can
> also say, I will play anything except 😛
>
> Vipps can wait.

## 2. The new idea in short

1. **A members' section at the bottom of the event page.** Signed-in active members see every
   club event as a level 2 page: the event information on top and «Spillbordet» below it.
   Non-members see exactly what they see today. A level 1 spillkveld has no public page, so a
   non-member still only sees the calendar row.
2. **One search box.** The placeholder is «Foreslå et spill å spille …». Typing filters the
   club's Brettspill list live: box picture on the left, name, player count and play time.
   The matching letters are underlined.
3. **Picking a game puts a table on the floor.** The game's box picture is the table. If the
   game already has a table, the row says «Står på bordet · 2 sitter» and picking it seats you
   there. So there is never more than one table per game per event.
4. **«Åpen for alt» is always there.** It is the first table on every floor and cannot be
   removed.
5. **Clicking a table seats you.** Your profile picture (or initials) appears around the table,
   with an orange ring. Click again («Reis deg») to stand up. You can sit at as many tables as
   you like.
6. **"Anything except X" comes from where you sit.** Sit at «Åpen for alt» and at the games you
   want most. Leaving a game out says you would rather not play it. An explicit «Alt unntatt …»
   list is open question 3.
7. **Each table shows whether it can be played,** from the game's player count in the
   Brettspill list: «Mangler 1 · 3–4», «Nok til et bord · 2–4», «6 vil spille · maks 5».
8. **No chat now.** The event chat (phase 7 WP3–WP5) waits until the board asks for it.
   Spillbordet works on its own.

## 3. What changes in the phase 7 plan

| Phase 7 plan                                                                                               | Now                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1: member page `/medlemsportal/arrangementer/:slug` with tabs Chat · Spillbord · Deltakere                | **Kept route, new layout.** The member page renders the level 2 event layout (`EventPageLayout`) with «Spillbordet» as its last section. Level 2 and 3 public pages show the same section at the bottom when an active member is signed in. No tabs. |
| D11: tables have a start time, duration, min/max, waitlist and states Forslag / Blir noe av / Fullt / Låst | **Dropped.** A table is a game at an event, nothing more. No time, no host, no seat limit, no waitlist, no lock. Player count comes from the Brettspill list and is shown, not enforced.                                                             |
| D12: tables appear in the chat as cards                                                                    | **Dropped for now.** No chat in this step. If the chat comes later, a table can still post a card.                                                                                                                                                   |
| D14: taking a seat signs you up for the event                                                              | **Kept** (open question 4). A seat at any table, «Åpen for alt» included, adds an `event_participants` row. Leaving the event removes all your seats. Spond events skip the coupling.                                                                |
| D16: per-member advisory locks                                                                             | **Kept** for the per-member limits below.                                                                                                                                                                                                            |
| Overlap rule, 5 tables per member, host edit/cancel, `HostTableDialog`, tags, note                         | **Dropped.** Sitting at several tables is the point.                                                                                                                                                                                                 |
| §4.4 `game_tables`, `game_table_seats`, RPCs                                                               | **Replaced** by §4 below. Same two table names, fewer columns, new RPCs.                                                                                                                                                                             |
| §6 notifications `table_seat_taken`, `table_confirmed`, `table_promoted`, `table_cancelled`                | **Dropped.** One optional category instead, open question 5.                                                                                                                                                                                         |
| WP3–WP5 (chat), WP8 (chat notifications)                                                                   | **Parked** until the board wants an event chat.                                                                                                                                                                                                      |
| WP6–WP7 (tables)                                                                                           | **Replaced** by T1–T3 in §7.                                                                                                                                                                                                                         |
| Realtime on `game_table_seats`                                                                             | **Changed.** Members cannot read `game_table_seats` rows of other members (see §5), so Realtime listens to a counter table with no personal data, and the page re-reads the view.                                                                    |

Nothing in this file needs Vipps. Phase 6 waits, per Martin.

## 4. Data model (migration in T1)

```sql
create table public.game_tables (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.event_windows (event_id) on delete cascade,
  scope_id text not null default '',       -- festival day key; '' for single-day events
  kind text not null check (kind in ('open', 'game')),
  game_id text,                            -- Sanity game _id; null only for 'open'
  game_title text,                         -- snapshot for the board view and notifications
  created_at timestamptz not null default now(),
  check ((kind = 'open') = (game_id is null)),
  check (kind = 'open' or char_length(game_title) between 1 and 80)
);
-- One table per game per event day, and one «Åpen for alt» per event day.
create unique index game_tables_one_per_game
  on public.game_tables (event_id, scope_id, coalesce(game_id, ''));

create table public.game_table_seats (
  table_id uuid not null references public.game_tables (id) on delete cascade,
  supabase_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (table_id, supabase_id)
);
create index game_table_seats_member_idx on public.game_table_seats (supabase_id);

-- Realtime signal without personal data: one row per event, bumped by a trigger on seats
-- and tables. The client listens here and re-reads game_table_floor.
create table public.game_floor_versions (
  event_id text primary key references public.event_windows (event_id) on delete cascade,
  version bigint not null default 0,
  updated_at timestamptz not null default now()
);
```

Columns dropped from the old §4.4: `host_id`, `starts_at`, `duration_min`, `seats_min`,
`seats_max`, `tags`, `note`, `confirmed_at`, `cancelled_at`, `cancel_reason`, seat `status` and
`position`. The enums `table_tag` and `table_seat_status` are not created.

**No proposer is stored.** A table belongs to the floor, not to a member. That keeps a hidden
member's id off the table row and means no one "owns" a table to cancel.

**«Åpen for alt» needs no seed.** The floor view always returns it. `game_table_join_open()`
inserts the row on the first seat (`on conflict do nothing`).

**A game table disappears when its last seat goes.** The leave RPC deletes a `game` table with
no seats left. «Åpen for alt» stays.

**View `game_table_floor`** (`security_invoker = false`, like `event_attendees`; same advisor
0010 note): one row per table for an event, with `seat_count`, `me_seated`, and `seats` as a JSON
array of `{ supabase_id, name, surname, photo_url, hidden }` from `profiles`. A member with
`show_in_attendee_lists = false` appears as `{ "hidden": true }` to others and by name to
themself and the board. The view returns rows only when `member_is_active()` and
`event_chat_state(event_id) in ('open', 'read_only')`, or `admin_session()`.
`event_chat_state()` keeps its name from the phase 7 plan; it reads `event_windows` and does not
need a chat to exist.

**Player count is not stored.** The client reads `playersMin`/`playersMax` from the same
Brettspill query that feeds the search, by `game_id`. The database does not need them, because
nothing is enforced.

### RPCs (all `security definer`, `set search_path = ''`, `revoke … from public, anon`)

| Function                                                                           | Does                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game_table_suggest(p_event_id, p_scope_id, p_game_id, p_game_title) returns uuid` | Active member (`not_member`). State `open` (`closed`). Advisory lock `tables:<uid>`. At most 5 games suggested by this member per event, counted in a private `game_table_suggestions(event_id, supabase_id, table_id)` log (`too_many_tables`). Inserts the table, or finds the existing one for that game (`on conflict … do nothing` then select). Seats the caller. Returns the table id. |
| `game_table_join(p_table_id)`                                                      | Active member. State `open`. Advisory lock `tables:<uid>`. At most 15 seats per member per event (`too_many_seats`). Inserts the seat (idempotent). Ensures `event_participants` unless `signup_method = 'spond'`.                                                                                                                                                                            |
| `game_table_join_open(p_event_id, p_scope_id)`                                     | Creates «Åpen for alt» if missing, then the same as `game_table_join`.                                                                                                                                                                                                                                                                                                                        |
| `game_table_leave(p_table_id)`                                                     | Removes the caller's seat. Deletes a `game` table with no seats left.                                                                                                                                                                                                                                                                                                                         |
| `game_table_remove(p_table_id, p_reason)`                                          | `admin_session()` only. Deletes a `game` table and its seats (for a wrong or joke title). Writes `admin_audit_log`.                                                                                                                                                                                                                                                                           |
| `game_table_remove_seat(p_table_id, p_supabase_id, p_reason)`                      | `admin_session()` only. Writes `admin_audit_log`.                                                                                                                                                                                                                                                                                                                                             |

The `event_participants` `after delete` trigger from the old §4.4 stays: leaving the event
removes your seats and deletes game tables left empty.

## 5. Security rules

1. **Members only.** Every read goes through `game_table_floor`, which returns nothing unless
   `member_is_active()` (or `admin_session()` for the board). Anonymous users and signed-in
   non-members get no rows. A disabled member loses access within one token lifetime.
2. **RLS on all three tables, deny by default.** `game_tables`: no member select (the view is
   the read path). `game_table_seats`: a member selects only their own rows
   (`supabase_id = auth.uid() and member_is_active()`); the board selects all with
   `admin_session()`. `game_floor_versions`: active members select (it holds only an event id
   and a number). No insert, update or delete grant for `anon` or `authenticated` on any of
   them.
3. **Writes only through the RPCs above.** Each checks `member_is_active()` itself; RLS is not
   the only guard.
4. **Hidden members stay hidden.** No table row carries a member id, and the seat table is not
   readable by others, so a hidden member's id cannot be read around the view. Realtime
   carries no personal data (it listens to `game_floor_versions`).
5. **Game title is plain text.** It is shown as a React text child, never as HTML. It is cut to
   80 characters. The client sends the title from the Brettspill list; the database cannot
   check it against Sanity, so the board can remove a table (`game_table_remove`).
6. **Flooding is capped.** 5 suggested games and 15 seats per member per event, under a
   per-member advisory lock so parallel requests cannot pass the count together.
7. **Window.** Members can sit and suggest from 30 days before the event until its end
   (`event_chat_state = 'open'`). The floor is readable but frozen for 30 days after.
8. **No change** to `admin_session()`, aal2, or existing policies on `event_participants`,
   `profiles` or `member_directory`.

pgTAP (T1): the role matrix (anon, non-member, disabled member, active member, admin aal1,
admin aal2) for the view and each RPC; one table per game under two parallel suggests; the
caps under parallel calls; hidden member masking; the empty-table delete; the
`event_participants` trigger; the GDPR cascade.

## 6. Frontend

- **Route:** `/medlemsportal/arrangementer/:slug` (kept from phase 7 WP2) renders
  `SingleEventPage`'s layout plus `GameFloorSection`. The level 1 calendar row links there for
  signed-in members («Se hvem som spiller hva»). Level 2/3 public pages render
  `GameFloorSection` at the bottom only for an active member. A visitor sees no teaser (open
  question 6).
- **`GameSearch`** (new `ui/` primitive, a combobox): `role="combobox"`, `aria-expanded`,
  `aria-activedescendant`, arrow keys, Enter, Escape. Filters the Brettspill list on the client
  (it is short), matching from the start of any word, case- and accent-insensitive. Up to 6
  rows. A row for a game already on the floor says «Står på bordet · n sitter» and its action is
  «Sett deg».
- **`GameTable`** (new `ui/` primitive): the box picture as the table (round or square, open
  question 1), seats placed around it, a status chip, and a `Button` «Sett deg» / «Reis deg».
  The whole table is one button with a name like «Sett deg ved Catan. 2 sitter, mangler 1.»
  Avatar stacks give a text alternative.
- **`GameFloorSection`**: heading «Spillbordet», kicker «Bare for medlemmer», count «14 kommer i
  kveld», search, floor (4 across on desktop, 2 on a phone), and «Du sitter ved: …».
  «Åpen for alt» first, then by seat count, then by name.
- **Data:** `src/supabase/queryHelpers/gameTables.ts` (`getFloor`, `suggestGame`, `joinTable`,
  `joinOpen`, `leaveTable`, `subscribeToFloor`), and a `useGameFloor` hook with optimistic
  sit/stand, Realtime on `game_floor_versions`, and 20-second polling while the tab is visible
  when the socket fails.
- **Festivals:** one floor per day, with a day switcher above the search (`scope_id`).
- **Board:** in the admin check-in view, a read-only list of tables with names, for the welcome
  desk, and a remove action.

## 7. Work packages (replace phase 7 WP6–WP7)

| WP  | What                                                                                                            | Depends on                    | Done when                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| T0  | The club's games in Sanity: move the 17 fallback games into `game` documents (open question 2)                  | Martin's go                   | `count(*[_type == "game"]) > 0` on production, and Brettspill shows them from Sanity.                    |
| T1  | Migration: tables, view, RPCs, trigger, `game_floor_versions`; pgTAP; GDPR rows                                 | Phase 7 WP1 (`event_windows`) | §5 tests pass in CI.                                                                                     |
| T2  | Member event page layout, `GameSearch`, `GameTable`, `GameFloorSection`, Realtime + polling; unit and e2e tests | T0, T1, phase 7 WP2 route     | Two browsers: one suggests Cascadia, the other sees it appear and sits down. axe clean. Works at 320 px. |
| T3  | Board view of tables (check-in), remove actions, audit entries                                                  | T1, phase 2 shell             | An admin removes a table; the audit log has it; members see it gone.                                     |

Phase 7 WP1 (`community` field + `event_windows`) and WP2 (member route, attendee count) still
come first.

## 8. Data and GDPR (replaces the tables row in phase 7 §9)

| Data                                 | Where                    | Purpose                    | Legal basis    | Who sees it                                           | Kept until          | On erasure |
| ------------------------------------ | ------------------------ | -------------------------- | -------------- | ----------------------------------------------------- | ------------------- | ---------- |
| Where you sit (which games you want) | `game_table_seats`       | Arranging play at an event | (b) membership | Active members (hidden members as "Et medlem"); board | Event end + 90 days | Cascade    |
| Games you suggested                  | `game_table_suggestions` | Rate limit                 | (f)            | Nobody but the server; board                          | Event end + 90 days | Cascade    |
| Game tables                          | `game_tables`            | The floor                  | Not personal   | Active members; board                                 | Event end + 90 days | —          |

Export adds `game_table_seats` (event title, game title, when). The nightly retention job
deletes tables (and so seats) 90 days after the event's end. Privacy policy section «Chat og
spillbord» becomes «Spillbordet» until a chat exists.

## 9. Decisions (Martin, 10 Dec 2026)

1. **Square tables.**
2. **Move the games into Sanity.** Done 10 Dec: 17 `game` documents with ids `game-<slug>`.
3. **No «Alt unntatt …» list.** Joining several tables already lets you pick the games you want
   and skip the rest.

Questions 4–7 keep the recommendation below until Martin says otherwise.

### T1 as built (differs from §4)

- **Not tied to `event_windows`** (phase 7 WP1 is not built). `event_id` is checked by length
  only, like `event_participants`. The page shows the floor for events that have not ended.
  Retention is 90 days after a table was made, in `run_retention()`.
- **Sign-up is a parameter.** Each sit action takes `p_sign_up`. The page passes `true` unless the
  event's sign-up is in Spond, since the database cannot read Sanity.
- **Admin functions** are `game_table_admin_remove(p_table_id)` and
  `game_table_admin_remove_seat(p_table_id, p_supabase_id)`, without a reason (a free-text
  reason would be redacted in the audit log anyway).
- **Export:** `member_data_export()` gains `gameTableSeats`.

### T2–T3 as built (11 Dec)

- **Member page:** `/medlemsportal/arrangementer/:slug` renders `EventPageRedesign` for any
  event, so a level 1 game night has Spillbordet too (PR #407). A festival slug redirects to
  its public page. Members' event links (front page, season board, Min side) go there when the
  event has no public page. New design only, like Spillbordet itself.
- **Festival days:** the festival page shows Spillbordet with a day switcher, one floor per day
  still to come (`scope_id` = the day's `_key`). A seat there does not sign anyone up, since the
  festival's sign-up is outside the club's own. The caps (5 suggestions, 15 seats) count the
  whole festival, not each day.
- **Board view:** door check-in (`/styreportal/innsjekk/:eventId`, new design) lists every
  table with names, grouped by day for a festival. The board removes a game table or one member
  after a second click; the database writes the audit row. «Åpen for alt» itself stays.

## Open questions (as asked on 10 Dec)

1. **Round or square tables?** Recommendation: **square**. Box art is square, the Brettspill
   page already uses square pictures, and a circle cuts the game's name off the box (compare
   the two mockups).
2. **The club's games are not in Sanity yet.** Production has 0 `game` documents. Brettspill
   shows 17 games built into the code. Recommendation: move those 17 into Sanity (T0), so the
   board can add games in Studio and the floor can point to them by id.
3. **Explicit «Alt unntatt …»?** Recommendation: **not now**. Sitting at «Åpen for alt» plus the
   games you want already says it. Add a short "not X" list on the «Åpen for alt» seat later if
   members ask.
4. **Does sitting at a table sign you up for the event?** Recommendation: **yes**, as phase 7
   D14 decided. Then «14 kommer i kveld» and the floor agree.
5. **A notification when your game gets enough players?** («Nok spillere til Cascadia»).
   Recommendation: **later**, with the PWA notifications in phase 5.
6. **Signed-out visitors on a level 2 page: nothing, or one line «Medlemmer kan se hvem som
   spiller hva. Logg inn»?** Recommendation: **one line, no counts, no names**. It tells members
   the feature exists.
7. **Games not in the list?** Recommendation: **list only**, as you wrote. The search says
   «Finner du ikke spillet? Bare spill fra klubbens Brettspill-liste kan velges.»
