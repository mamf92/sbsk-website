// Queues the member notifications that depend on the calendar and on news: a reminder the day
// before an event you signed up for, and a note when the club publishes news. Called by the
// database every hour. It takes no input and only ever queues rows whose `dedupe_key` is unique,
// so calling it early, late or twice changes nothing. The sender (`push-send`) does the rest.
//
// Content comes from Sanity's public CDN (no token, published documents only).
import { serviceClient } from '../_shared/auth.ts';
import { corsHeaders, json } from '../_shared/http.ts';

const SANITY = 'https://85tc4tb0.apicdn.sanity.io/v2024-01-01/data/query/production';
const HOUR = 3_600_000;

async function sanity<T>(query: string, params: Record<string, string>): Promise<T[]> {
  const url = new URL(SANITY);
  url.searchParams.set('query', query);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(`$${key}`, JSON.stringify(value));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`sanity ${response.status}`);
  return ((await response.json()).result ?? []) as T[];
}

function osloHour(at: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(at)
      .find((part) => part.type === 'hour')?.value ?? '0',
  );
}

function osloTime(at: Date): string {
  return new Intl.DateTimeFormat('nb-NO', {
    timeZone: 'Europe/Oslo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(at);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  const db = serviceClient();
  const now = new Date();
  const queued = { reminders: 0, news: 0 };

  // News: every post published in the last 48 hours that has not been announced. Game reports
  // are left out; they are not news.
  try {
    const posts = await sanity<{ _id: string; title: string; slug: string }>(
      `*[_type == "post" && defined(slug.current) && category in ["nyheter", "arrangementer"] && publishedAt >= $since]{_id, title, "slug": slug.current}`,
      { since: new Date(now.getTime() - 48 * HOUR).toISOString() },
    );
    if (posts.length > 0) {
      const { data } = await db
        .from('notification_outbox')
        .upsert(
          posts.map((post) => ({
            kind: 'club_news',
            audience: 'all_members',
            params: { title: post.title },
            url: `/innlegg/${post.slug}`,
            dedupe_key: `club_news:${post._id}`,
          })),
          { onConflict: 'dedupe_key', ignoreDuplicates: true },
        )
        .select('id');
      queued.news = data?.length ?? 0;
    }
  } catch {
    /* Sanity unreachable: the next run tries again */
  }

  // Reminders: once a day, at 10:00 Oslo, for events that start tomorrow.
  if (osloHour(now) === 10) {
    try {
      const events = await sanity<{ _id: string; title: string; start: string }>(
        `*[_type == "event" && defined(eventStartTime) && eventStartTime >= $from && eventStartTime < $to]{_id, "title": coalesce(title.nb, title), "start": eventStartTime}`,
        {
          from: new Date(now.getTime() + 14 * HOUR).toISOString(),
          to: new Date(now.getTime() + 38 * HOUR).toISOString(),
        },
      );
      for (const event of events) {
        const { data: going } = await db
          .from('event_participants')
          .select('supabase_id')
          .eq('event_id', event._id);
        const rows = (going ?? []).map((p: { supabase_id: string }) => ({
          kind: 'event_reminder',
          audience: 'member',
          supabase_id: p.supabase_id,
          params: { title: event.title, time: osloTime(new Date(event.start)) },
          url: '/kalender',
          dedupe_key: `event_reminder:${event._id}:${p.supabase_id}`,
        }));
        if (rows.length === 0) continue;
        const { data } = await db
          .from('notification_outbox')
          .upsert(rows, { onConflict: 'dedupe_key', ignoreDuplicates: true })
          .select('id');
        queued.reminders += data?.length ?? 0;
      }
    } catch {
      /* The 10:00 check passes once a day, so one failed run is one missed day of reminders. */
    }
  }

  if (queued.news + queued.reminders > 0) {
    await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/push-send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    }).catch(() => {});
  }
  return json(req, queued);
});
