-- Member notification kinds: the queue accepts them, refuses a repeat of the same dedupe key,
-- and can aim a row at one device.
begin;
\ir helpers/auth.sql
select plan(6);
select tests.seed();
delete from public.notification_outbox;

select lives_ok(
  $$insert into public.notification_outbox (kind, audience, url, dedupe_key, params)
    values ('club_news', 'all_members', '/innlegg/hei', 'club_news:post-1', '{"title": "Hei"}')$$,
  'club news is queued for every member'
);
select throws_ok(
  $$insert into public.notification_outbox (kind, audience, url, dedupe_key)
    values ('club_news', 'all_members', '/innlegg/hei', 'club_news:post-1')$$,
  '23505', null, 'the same news is never queued twice'
);
select lives_ok(
  format($$insert into public.notification_outbox (kind, audience, supabase_id, url, dedupe_key)
    values ('event_reminder', 'member', %L, '/kalender', 'event_reminder:evt-1:a')$$, tests.user_id('a@example.no')),
  'an event reminder is queued for one member'
);
select throws_ok(
  $$insert into public.notification_outbox (kind, audience, url) values ('nonsense', 'admins', '/')$$,
  '23514', null, 'an unknown kind is refused'
);
select throws_ok(
  $$insert into public.notification_outbox (kind, audience, url) values ('test', 'everyone', '/')$$,
  '23514', null, 'an unknown audience is refused'
);

select tests.authenticate_as('a@example.no');
select throws_ok($$select * from public.notification_outbox$$, '42501', null, 'members still cannot read the queue');

select * from finish();
rollback;
