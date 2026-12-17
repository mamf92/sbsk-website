-- Member notifications (phase 5, part B, second slice): a reminder the day before an event you
-- signed up for, and a note when the club publishes news. Same rules as the board's kinds: the
-- text holds an event or post title (public, from Sanity) and never a person.
--
-- Also: the queue can aim one notification at one device, so a device that failed is retried
-- without sending again to the devices that already got it, and a queue row can carry a
-- `dedupe_key`, so a job that runs every hour never queues the same reminder twice.

alter table public.notification_outbox
  add column if not exists dedupe_key text,
  add column if not exists subscription_id uuid references public.push_subscriptions (id) on delete cascade;

-- Not partial: `ON CONFLICT (dedupe_key)` from the Edge Function needs a plain unique index.
-- Rows without a key (NULL) never collide.
create unique index if not exists notification_outbox_dedupe_key
  on public.notification_outbox (dedupe_key);

alter table public.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check check (kind in (
  'admin_new_registration', 'admin_new_member', 'admin_contact_message', 'test',
  'event_reminder', 'club_news'
));

alter table public.notification_outbox drop constraint if exists notification_outbox_audience_check;
alter table public.notification_outbox add constraint notification_outbox_audience_check
  check (audience in ('member', 'admins', 'all_members'));

-- Ask one of our own functions to run now. Same guard as push_kick(): never raises.
create or replace function public.push_call(p_function text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if p_function not in ('push-send', 'push-reminders') then
    return;
  end if;
  if to_regnamespace('net') is not null then
    execute format($q$
      select net.http_post(
        url := %L,
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb,
        timeout_milliseconds := 5000
      )
    $q$, 'https://ifdxcpntwugfggcripkw.supabase.co/functions/v1/' || p_function);
  end if;
exception when others then
  null;
end;
$$;
revoke execute on function public.push_call(text) from public, anon, authenticated;

-- Hourly: the function itself decides whether it is reminder time (10:00 in Oslo) and always
-- looks for news published since the last run.
do $$
begin
  if to_regnamespace('cron') is not null then
    perform cron.schedule('push-reminders', '0 * * * *', $job$select public.push_call('push-reminders')$job$);
  end if;
exception when others then
  raise notice 'push: reminder job not scheduled (%)', sqlerrm;
end;
$$;

-- The claim now hands the sender the new columns too (it returns whole rows already).
