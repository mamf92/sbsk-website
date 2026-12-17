import { allowedOrigin } from './notifications.ts';

/** CORS for the site's own origins only; the JSON helper every function answers with. */
export function corsHeaders(req: Request): Record<string, string> {
  const extra = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').filter(Boolean);
  const origin = allowedOrigin(req.headers.get('origin'), extra);
  return {
    ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  });
}
