// Drains the notification queue. Called by the database straight after something is queued, and
// once a minute as a backstop. It takes no input and sends only what is already in the queue, so
// it needs no secret: calling it early or often changes nothing. The queue, not the caller,
// decides who gets what.
import webpush from 'npm:web-push@3.6.7';
import { serviceClient } from '../_shared/auth.ts';
import { corsHeaders, json } from '../_shared/http.ts';
import {
  backoffMinutes,
  isAllowedPushEndpoint,
  isEnabled,
  isKnownKind,
  MAX_ATTEMPTS,
  MAX_FAILURES_BEFORE_REMOVAL,
  render,
  sendTime,
} from '../_shared/notifications.ts';

type Row = {
  id: number;
  kind: string;
  audience: 'member' | 'admins';
  supabase_id: string | null;
  params: Record<string, unknown>;
  url: string;
  attempts: number;
};
type Subscription = {
  id: string;
  supabase_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  failure_count: number;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: corsHeaders(req) });

  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const subject = Deno.env.get('VAPID_SUBJECT');
  if (!publicKey || !privateKey || !subject) return json(req, { error: 'not_configured' }, 503);
  webpush.setVapidDetails(subject, publicKey, privateKey);

  const db = serviceClient();
  const { data: claimed, error } = await db.rpc('push_claim_outbox', { p_limit: 50 });
  if (error) return json(req, { error: 'claim_failed' }, 500);

  const now = new Date();
  let sent = 0;
  for (const row of (claimed ?? []) as Row[]) {
    sent += await handle(db, row, now);
  }
  return json(req, { claimed: (claimed ?? []).length, sent });
});

async function handle(db: ReturnType<typeof serviceClient>, row: Row, now: Date): Promise<number> {
  const finish = (status: string, extra: Record<string, unknown> = {}) =>
    db
      .from('notification_outbox')
      .update({ status, claimed_at: null, ...extra })
      .eq('id', row.id);

  if (!isKnownKind(row.kind) || !row.url.startsWith('/')) {
    await finish('skipped');
    return 0;
  }
  const kind = row.kind;

  // Quiet hours: put it back, and do not count the wait as an attempt.
  const at = sendTime(kind, now);
  if (at > now) {
    await finish('pending', {
      not_before: at.toISOString(),
      attempts: Math.max(0, row.attempts - 1),
    });
    return 0;
  }

  let recipients: string[] = [];
  if (row.audience === 'admins') {
    const { data } = await db
      .from('members')
      .select('supabase_id')
      .eq('is_admin', true)
      .eq('status', 'active')
      .not('supabase_id', 'is', null);
    recipients = (data ?? []).map((m: { supabase_id: string }) => m.supabase_id);
  } else if (row.supabase_id) {
    recipients = [row.supabase_id];
  }
  if (recipients.length === 0) {
    await finish('sent');
    return 0;
  }

  const [{ data: prefs }, { data: profiles }, { data: subs }] = await Promise.all([
    db
      .from('notification_preferences')
      .select('supabase_id, categories')
      .in('supabase_id', recipients),
    db.from('profiles').select('supabase_id, locale').in('supabase_id', recipients),
    db
      .from('push_subscriptions')
      .select('id, supabase_id, endpoint, p256dh, auth, failure_count')
      .in('supabase_id', recipients),
  ]);
  const categories = new Map<string, unknown>(
    (prefs ?? []).map((p: { supabase_id: string; categories: unknown }) => [
      p.supabase_id,
      p.categories,
    ]),
  );
  const locales = new Map<string, string>(
    (profiles ?? []).map((p: { supabase_id: string; locale: string }) => [p.supabase_id, p.locale]),
  );

  let delivered = 0;
  let transientFailures = 0;
  let wanted = 0;
  for (const sub of (subs ?? []) as Subscription[]) {
    if (!isEnabled(kind, categories.get(sub.supabase_id))) continue;
    if (!isAllowedPushEndpoint(sub.endpoint)) {
      await db.from('push_subscriptions').delete().eq('id', sub.id);
      continue;
    }
    wanted += 1;
    const { title, body } = render(kind, locales.get(sub.supabase_id));
    const payload = JSON.stringify({ title, body, url: row.url, tag: `${kind}:${row.id}` });
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload,
        { TTL: 86_400, urgency: 'normal' },
      );
      delivered += 1;
      await db
        .from('push_subscriptions')
        .update({ last_success_at: now.toISOString(), failure_count: 0 })
        .eq('id', sub.id);
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await db.from('push_subscriptions').delete().eq('id', sub.id);
      } else {
        transientFailures += 1;
        const failures = sub.failure_count + 1;
        if (failures >= MAX_FAILURES_BEFORE_REMOVAL) {
          await db.from('push_subscriptions').delete().eq('id', sub.id);
        } else {
          await db.from('push_subscriptions').update({ failure_count: failures }).eq('id', sub.id);
        }
      }
    }
  }

  if (wanted > 0 && delivered === 0 && transientFailures > 0) {
    if (row.attempts >= MAX_ATTEMPTS) await finish('failed');
    else {
      const retryAt = new Date(now.getTime() + backoffMinutes(row.attempts) * 60_000);
      await finish('pending', { not_before: retryAt.toISOString() });
    }
    return 0;
  }
  await finish('sent');
  return delivered;
}
