// «Send en testvarsling»: queues one notification to the caller's own devices and asks the sender
// to run. Three an hour per person, so the button cannot be used to spam a phone.
import { requireMember, serviceClient } from '../_shared/auth.ts';
import { corsHeaders, json } from '../_shared/http.ts';

const PER_HOUR = 3;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405);

  const me = await requireMember(req);
  if (!me) return json(req, { error: 'not_member' }, 403);

  const db = serviceClient();
  const { count: devices } = await db
    .from('push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('supabase_id', me.userId);
  if (!devices) return json(req, { error: 'no_device' }, 409);

  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { count: recent } = await db
    .from('notification_outbox')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'test')
    .eq('supabase_id', me.userId)
    .gte('created_at', since);
  if ((recent ?? 0) >= PER_HOUR) return json(req, { error: 'rate_limited' }, 429);

  const { error } = await db
    .from('notification_outbox')
    .insert({ kind: 'test', audience: 'member', supabase_id: me.userId, url: '/' });
  if (error) return json(req, { error: 'failed' }, 500);

  await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/push-send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  }).catch(() => {});
  return json(req, { ok: true });
});
