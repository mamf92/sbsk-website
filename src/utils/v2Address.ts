/**
 * The next version is a second build of the site one segment down, at `<base>/v2/`
 * (`.github/actions/build-site`). The MVP at the root forwards the sign-in and member pages it no
 * longer has to the same page there, so old bookmarks and emailed links keep working.
 */

/** Whether this build is the one served at `<base>/v2/`. */
export const isV2Build = /\/v2\/$/.test(import.meta.env.BASE_URL);

/**
 * Paths, relative to the router, that the MVP sends on to /v2/ when it does not serve them
 * itself. Kept as plain route patterns so `src/main.tsx` can use them as they are.
 */
export const MEMBER_PATHS = ['lag-medlemsprofil', 'personvern', 'vilkår', 'konto-slettet'];
export const PORTAL_PATHS = [
  'login',
  'glemt-passord',
  'nytt-passord',
  'to-faktor/*',
  'styreportal/*',
  'medlemsportal/*',
];

/**
 * The same page under /v2/. `pathname` is the router's (no base); the query and hash are kept,
 * which carries a password-reset link's token across.
 */
export function v2Href(
  pathname: string,
  search = '',
  hash = '',
  base: string = import.meta.env.BASE_URL,
): string {
  return `${base.replace(/\/?$/, '/')}v2${pathname.startsWith('/') ? '' : '/'}${pathname}${search}${hash}`;
}
