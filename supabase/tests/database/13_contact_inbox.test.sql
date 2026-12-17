-- Kontakt oss and «Meldinger»: anyone submits through one function, nobody writes the table
-- directly, only aal2 admins read and triage, rate limits and retention hold.
begin;
\ir helpers/auth.sql
select plan(32);
select tests.seed();

create or replace function tests.contact_id(p_email text)
returns uuid
language sql
security definer
set search_path to 'public'
as $$
  select id from public.contact_messages where email = lower(p_email) order by created_at desc limit 1
$$;
create or replace function tests.contact_count()
returns bigint
language sql
security definer
set search_path to 'public'
as $$
  select count(*) from public.contact_messages
$$;
grant execute on all functions in schema tests to anon, authenticated;

create or replace function tests.as_client(p_ip text)
returns void
language plpgsql
as $$
begin
  perform set_config('request.headers', json_build_object('x-forwarded-for', p_ip || ', 10.0.0.1')::text, true);
end;
$$;
grant execute on function tests.as_client(text) to anon, authenticated;

-- submitting
select tests.as_anon();
select tests.as_client('203.0.113.1');
select lives_ok(
  $$select public.submit_contact_message(' Sara ', ' Sara@Example.NO ', 'Hei! Når er neste kveld?', 'event', 'en', '', 9000)$$,
  'an anonymous visitor sends a message'
);
select throws_ok(
  $$insert into public.contact_messages (name, email, message) values ('Bot', 'bot@example.no', 'spam')$$,
  '42501', null, 'an anonymous visitor cannot insert directly'
);
select throws_ok(
  'select * from public.contact_messages',
  '42501', null, 'an anonymous visitor cannot read messages'
);
select lives_ok(
  $$select public.submit_contact_message('Bot', 'bot@example.no', 'buy now', 'other', 'nb', 'http://spam', 9000)$$,
  'a filled honeypot answers like a success'
);
select lives_ok(
  $$select public.submit_contact_message('Bot', 'bot@example.no', 'buy now', 'other', 'nb', '', 500)$$,
  'a too-fast submit answers like a success'
);
select is(tests.contact_count(), 1::bigint, 'honeypot and too-fast submits store nothing');
select throws_ok(
  $$select public.submit_contact_message('Sara', 'not-an-email', 'Hei', 'other', 'nb', '', 9000)$$,
  '22023', 'invalid_input', 'a bad address is refused'
);
select throws_ok(
  $$select public.submit_contact_message('Sara', 'sara@example.no', repeat('x', 2001), 'other', 'nb', '', 9000)$$,
  '22023', 'invalid_input', 'a message over 2000 characters is refused'
);
select throws_ok(
  $$select public.submit_contact_message('Sara', 'sara@example.no', 'Hei', 'jobs', 'nb', '', 9000)$$,
  '22023', 'invalid_input', 'an unknown topic is refused'
);

-- rate limits: 3 per sender in 10 minutes
select lives_ok(
  $$select public.submit_contact_message('Sara', 'sara2@example.no', 'To', 'other', 'nb', '', 9000)$$,
  'a second message from the same sender'
);
select lives_ok(
  $$select public.submit_contact_message('Sara', 'sara3@example.no', 'Tre', 'other', 'nb', '', 9000)$$,
  'a third message from the same sender'
);
select throws_ok(
  $$select public.submit_contact_message('Sara', 'sara4@example.no', 'Fire', 'other', 'nb', '', 9000)$$,
  'P0001', 'rate_limited', 'a fourth in ten minutes is refused'
);
select tests.as_client('203.0.113.2');
select lives_ok(
  $$select public.submit_contact_message('Ola', 'ola@example.no', 'Hei', null, null, '', 9000)$$,
  'another sender is not limited'
);

-- 5 per email address per day, whatever the IP
select tests.as_owner();
insert into public.contact_messages (name, email, message, created_at)
select 'Spam', 'flood@example.no', 'x', now() - interval '1 hour' from generate_series(1, 5);
select tests.as_anon();
select tests.as_client('203.0.113.3');
select throws_ok(
  $$select public.submit_contact_message('Spam', 'Flood@example.no', 'x', 'other', 'nb', '', 9000)$$,
  'P0001', 'rate_limited', 'a sixth message from one address in a day is refused'
);

-- reading
select tests.authenticate_as('a@example.no');
select is_empty('select * from public.contact_messages', 'a member reads no messages');
select tests.authenticate_as('admin@example.no', 'aal1');
select is_empty('select * from public.contact_messages', 'an admin at aal1 reads none');
select tests.authenticate_as('admin@example.no', 'aal2');
select results_eq(
  $$select name, email, topic::text, locale, status::text, sender_key is not null
    from public.contact_messages where email = 'sara@example.no'$$,
  $$values ('Sara'::text, 'sara@example.no'::text, 'event'::text, 'en'::text, 'new'::text, true)$$,
  'an admin at aal2 reads the message, trimmed, with topic, locale and a sender key'
);
select throws_ok(
  format($$update public.contact_messages set status = 'done' where id = %L$$, tests.contact_id('sara@example.no')),
  '42501', null, 'not even an admin updates the table directly'
);

-- triage
select tests.authenticate_as('a@example.no');
select throws_ok(
  format('select public.contact_take(%L)', tests.contact_id('sara@example.no')),
  '42501', 'not_admin', 'a member cannot take a message'
);
select tests.authenticate_as('admin@example.no', 'aal1');
select throws_ok(
  format('select public.contact_take(%L)', tests.contact_id('sara@example.no')),
  '42501', 'not_admin', 'an admin at aal1 cannot take a message'
);
select tests.authenticate_as('admin@example.no', 'aal2');
select lives_ok(
  format('select public.contact_take(%L)', tests.contact_id('sara@example.no')),
  'an admin at aal2 takes it'
);
select results_eq(
  format('select status::text, assigned_to from public.contact_messages where id = %L', tests.contact_id('sara@example.no')),
  format($$values ('in_progress'::text, %L::uuid)$$, tests.member_id('admin@example.no')),
  'it is under arbeid, with the admin''s name on it'
);
select throws_ok(
  format('select public.contact_assign(%L, %L)', tests.contact_id('sara@example.no'), tests.member_id('a@example.no')),
  'P0001', 'not_board_member', 'it cannot be handed to someone outside the board'
);
select lives_ok(
  format('select public.contact_add_note(%L, %L)', tests.contact_id('sara@example.no'), 'Svarte på e-post'),
  'an admin adds a note'
);
select results_eq(
  'select body, author_id from public.contact_message_notes',
  format($$values ('Svarte på e-post'::text, %L::uuid)$$, tests.member_id('admin@example.no')),
  'the note carries its author'
);
select lives_ok(
  format($$select public.contact_set_status(%L, 'done')$$, tests.contact_id('sara@example.no')),
  'an admin marks it done'
);
select results_eq(
  format('select status::text, done_by, done_at is not null from public.contact_messages where id = %L', tests.contact_id('sara@example.no')),
  format($$values ('done'::text, %L::uuid, true)$$, tests.member_id('admin@example.no')),
  'done records who and when'
);
select throws_ok(
  format($$select public.contact_set_status(%L, 'archived')$$, tests.contact_id('sara@example.no')),
  '22023', 'invalid_status', 'an unknown status is refused'
);

-- retention: spam after 30 days
select tests.as_owner();
update public.contact_messages set status = 'spam', done_at = now() - interval '31 days'
where email = 'flood@example.no';
select tests.authenticate_as('admin@example.no', 'aal2');
select lives_ok('select public.run_retention()', 'retention runs');
select tests.as_owner();
select is(
  (select count(*) from public.contact_messages where email = 'flood@example.no'),
  0::bigint, 'old spam is purged'
);

-- delete, with its notes
select tests.authenticate_as('admin@example.no', 'aal2');
select lives_ok(
  format('delete from public.contact_messages where id = %L', tests.contact_id('sara@example.no')),
  'an admin deletes a message'
);
select tests.as_owner();
select is((select count(*) from public.contact_message_notes), 0::bigint, 'its notes go with it');

select * from finish();
rollback;
