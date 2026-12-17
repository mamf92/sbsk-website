// What a push message carries, and where a tap on it may lead. Kept out of the service worker
// so Vitest covers it. A push can arrive from outside our own code path, so nothing in it is
// trusted: a message that does not have the expected shape is dropped, and the link is only ever
// followed when it stays on this site.

export type PushPayload = {
  title: string;
  body: string;
  /** A path on this site, such as `/styreportal/meldinger`. */
  url: string;
  tag: string;
};

const MAX_TITLE = 80;
const MAX_BODY = 200;

export function parsePushPayload(value: unknown): PushPayload | null {
  if (typeof value !== 'object' || value === null) return null;
  const { title, body, url, tag } = value as Record<string, unknown>;
  if (typeof title !== 'string' || title.length === 0 || title.length > MAX_TITLE) return null;
  if (typeof body !== 'string' || body.length > MAX_BODY) return null;
  return {
    title,
    body,
    url: typeof url === 'string' ? url : '/',
    tag: typeof tag === 'string' && tag.length <= 100 ? tag : 'sbsk',
  };
}

/**
 * Resolves a path against the app's scope (`https://example/sbsk-website/`) and returns it only if
 * it ends up inside that scope on the same origin. `javascript:` links, other sites and
 * protocol-relative `//host` paths all fall back to the scope's own start page.
 */
export function safeSameOriginUrl(url: unknown, scope: string): string {
  const fallback = new URL(scope).href;
  if (typeof url !== 'string' || url.startsWith('//') || !url.startsWith('/')) return fallback;
  try {
    const base = new URL(scope);
    const target = new URL(url.replace(/^\//, ''), base);
    if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname))
      return fallback;
    return target.href;
  } catch {
    return fallback;
  }
}
