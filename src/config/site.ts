/**
 * Where the site lives. The club's own domain from the launch on (docs/LAUNCH_DOMAIN.md);
 * the GitHub Pages address before it, which GitHub then redirects to the domain. Editors have
 * pasted links with either address into Sanity, so both count as links to this site.
 */
export const CLUB_ORIGIN = 'https://stavangerbrettspillklubb.no';

/** The same domain with `www.`, which GitHub Pages redirects to the bare domain. */
export const CLUB_WWW_ORIGIN = 'https://www.stavangerbrettspillklubb.no';

/** The GitHub Pages address the site had before the launch, repository path included. */
export const LEGACY_PAGES_URL = 'https://mamf92.github.io/sbsk-website';

/** The repository path in `LEGACY_PAGES_URL`, which is not part of any route. */
export const LEGACY_BASE = '/sbsk-website';

/** True when `url` is `site` itself or something below it (not `site` + more letters). */
export function isUnder(url: string, site: string): boolean {
  if (!url.startsWith(site)) return false;
  const next = url.charAt(site.length);
  return next === '' || next === '/' || next === '?' || next === '#';
}
