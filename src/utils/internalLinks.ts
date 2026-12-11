// Shared by CalendarSection and PostsSection: both render a Sanity-authored `links[]` array
// whose `url` is often the full deployed URL an editor copied from the address bar, rather
// than a bare path. Both the club's domain and the old GitHub Pages address count, since
// content written before the launch carries the old one (src/config/site.ts).
import {
  CLUB_ORIGIN,
  CLUB_WWW_ORIGIN,
  LEGACY_BASE,
  LEGACY_PAGES_URL,
  isUnder,
} from '../config/site';

// The router's basename (`VITE_BASE`, "/sbsk-website/" on Pages) is not part of the paths
// `useNavigate()` expects — it prepends the basename itself (see main.tsx) — but it *is* part
// of a pasted deployed URL, so it has to be stripped before handing a path to
// `navigate()`. Passing an already-based path straight to `navigate()` under a non-root
// basename double-applies it and the route fails to match, landing on the 404 page (#22).
// Mirrors `ROUTER_BASE` in portableTextComponents.tsx, which strips the same prefix for
// `<Link to>`.
const ROUTER_BASE = (import.meta.env.VITE_BASE || '/').replace(/\/+$/, '');

// This build's base below the site's root: "/redesign" in the preview, "" on the live site,
// whether the build is for github.io (`/sbsk-website/redesign/`) or the domain (`/redesign/`).
const SITE_BASE = ROUTER_BASE.startsWith(LEGACY_BASE)
  ? ROUTER_BASE.slice(LEGACY_BASE.length)
  : ROUTER_BASE;

function stripBase(path: string): string {
  if (SITE_BASE && (path === SITE_BASE || path.startsWith(`${SITE_BASE}/`))) {
    return path.slice(SITE_BASE.length) || '/';
  }
  return path;
}

// A root-relative path counts too, now that hero links let an editor type `/kalender` rather
// than pasting the deployed URL (#255). `//evil.com` is excluded deliberately: it also starts
// with a slash but is protocol-relative, so treating it as internal would hand an off-site
// destination to `navigate()`.
export function isInternalLink(url: string): boolean {
  return (
    isUnder(url, LEGACY_PAGES_URL) ||
    isUnder(url, CLUB_ORIGIN) ||
    isUnder(url, CLUB_WWW_ORIGIN) ||
    (url.startsWith('/') && !url.startsWith('//'))
  );
}

/** `url` resolved to a basename-relative path, safe to pass to `useNavigate()`. Only meaningful
 *  once `isInternalLink(url)` is true. */
export function internalLinkPath(url: string): string {
  const path = new URL(url, window.location.href).pathname;
  // The old address carries the repository path whatever this build's base is; the club's
  // domain serves the site from its root. What is left may still hold the preview's
  // `/redesign`, which the preview build's router adds itself.
  if (isUnder(url, LEGACY_PAGES_URL)) return stripBase(path.slice(LEGACY_BASE.length) || '/');
  if (isUnder(url, CLUB_ORIGIN) || isUnder(url, CLUB_WWW_ORIGIN)) return stripBase(path);
  if (ROUTER_BASE && path.startsWith(ROUTER_BASE)) {
    return path.slice(ROUTER_BASE.length) || '/';
  }
  return path;
}
