// Saves a device that said yes to notifications. The browser cannot write the table itself: this
// function checks the address belongs to a browser vendor's push service (see
// `isAllowedPushEndpoint`), so the sender can never be turned into a way to call any server.
import { requireMember, serviceClient } from '../_shared/auth.ts';
import { corsHeaders, json } from '../_shared/http.ts';
import { isAllowedPushEndpoint, isBase64Url } from '../_shared/notifications.ts';

const MAX_DEVICES_PER_PERSON = 10;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405);

  const me = await requireMember(req);
  if (!me) return json(req, { error: 'not_member' }, 403);

  let body: {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
    userAgent?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return json(req, { error: 'invalid_input' }, 400);
  }
  const { endpoint, keys } = body;
  if (
    !isAllowedPushEndpoint(endpoint) ||
    !isBase64Url(keys?.p256dh, 200) ||
    !isBase64Url(keys?.auth, 100)
  ) {
    return json(req, { error: 'invalid_input' }, 400);
  }
  const userAgent = typeof body.userAgent === 'string' ? body.userAgent.slice(0, 300) : null;

  const db = serviceClient();
  // The same device signing in as someone else moves to them: the endpoint is unique.
  const { error } = await db.from('push_subscriptions').upsert(
    {
      supabase_id: me.userId,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      user_agent: userAgent,
      failure_count: 0,
    },
    { onConflict: 'endpoint' },
  );
  if (error) return json(req, { error: 'failed' }, 500);

  // Keep the newest few devices per person.
  const { data: all } = await db
    .from('push_subscriptions')
    .select('id')
    .eq('supabase_id', me.userId)
    .order('created_at', { ascending: false });
  const extra = (all ?? []).slice(MAX_DEVICES_PER_PERSON).map((row: { id: string }) => row.id);
  if (extra.length > 0) await db.from('push_subscriptions').delete().in('id', extra);

  return json(req, { ok: true });
});
