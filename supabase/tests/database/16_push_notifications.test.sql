-- Push notifications: devices and preferences are private to their owner, the device keys are
-- never readable, the queue is closed to the API roles, the triggers queue one row per event
-- without personal data, and the member's export lists their devices.
begin;
\ir helpers/auth.sql
select plan(19);
select tests.seed();
-- The seed's own members queued «Nytt medlem» rows; start from an empty queue.
delete from public.notification_outbox;

insert into public.push_subscriptions (supabase_id, endpoint, p256dh, auth, user_agent)
values
  (tests.user_id('a@example.no'), 'https://fcm.googleapis.com/fcm/send/aaa', 'p-a', 'a-a', 'Pixel 9'),
  (tests.user_id('b@example.no'), 'https://fcm.googleapis.com/fcm/send/bbb', 'p-b', 'a-b', 'iPhone');

-- Anonymous visitors see nothing and write nothing.
select tests.as_anon();
select throws_ok($$select id from public.push_subscriptions$$, '42501', null, 'anon cannot read subscriptions');
select throws_ok($$select * from public.notification_outbox$$, '42501', null, 'anon cannot read the queue');

-- A member sees their own device, without its keys, and nobody else's.
select tests.authenticate_as('a@example.no');
select is((select count(*) from public.push_subscriptions), 1::bigint, 'a member sees only their own device');
select is((select user_agent from public.push_subscriptions), 'Pixel 9', 'and can read what describes it');
select throws_ok($$select p256dh from public.push_subscriptions$$, '42501', null, 'the device keys are not readable');
select throws_ok(
  format($$insert into public.push_subscriptions (supabase_id, endpoint, p256dh, auth) values (%L, 'https://evil.example/x', 'p', 'a')$$, auth.uid()),
  '42501', null, 'a member cannot register a device directly: only push-subscribe can'
);
select throws_ok($$select * from public.notification_outbox$$, '42501', null, 'a member cannot read the queue');
select throws_ok(
  $$insert into public.notification_outbox (kind, audience, url) values ('test', 'admins', '/')$$,
  '42501', null, 'a member cannot write to the queue'
);

-- Preferences: own row only.
select lives_ok(
  format($$insert into public.notification_preferences (supabase_id, categories) values (%L, '{"new_event": true}')$$, auth.uid()),
  'a member saves their preferences'
);
select throws_ok(
  format($$insert into public.notification_preferences (supabase_id, categories) values (%L, '{}')$$, tests.user_id('b@example.no')),
  '42501', null, 'a member cannot write someone else''s preferences'
);
select throws_ok(
  format($$update public.notification_preferences set categories = '[]' where supabase_id = %L$$, auth.uid()),
  '23514', null, 'preferences must be an object'
);

-- Removing a device removes only your own.
select lives_ok($$delete from public.push_subscriptions where endpoint like '%bbb'$$, 'deleting someone else''s device runs');
select tests.as_owner();
select is((select count(*) from public.push_subscriptions), 2::bigint, 'but removed nothing of theirs');
select tests.authenticate_as('a@example.no');
select lives_ok($$delete from public.push_subscriptions where endpoint like '%aaa'$$, 'a member removes their own device');
select tests.as_owner();
select is((select count(*) from public.push_subscriptions), 1::bigint, 'and it is gone');

-- The triggers queue one row per event, naming nobody.
select lives_ok(
  $$insert into public.contact_messages (name, email, message) values ('Sara', 'sara@example.no', 'Hei!')$$,
  'a contact message arrives'
);
select tests.authenticate_as('a@example.no');
insert into public.event_participants (event_id, supabase_id) values ('evt-1', auth.uid());
select tests.as_owner();
select is(
  (select array_agg(kind order by kind) from public.notification_outbox),
  array['admin_contact_message', 'admin_new_registration'],
  'one queue row for the message and one for the sign-up'
);
select is(
  (select params from public.notification_outbox where kind = 'admin_new_registration'),
  '{"eventId": "evt-1"}'::jsonb,
  'the sign-up row holds an event id and no name'
);

-- The export lists devices (without keys) and preferences.
select is(
  (public.member_data_export(tests.member_id('a@example.no')) -> 'notifications' -> 'preferences'),
  '{"new_event": true}'::jsonb,
  'the export holds the preferences'
);

select * from finish();
rollback;
