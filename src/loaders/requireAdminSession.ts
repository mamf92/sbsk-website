import { redirect } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';
import { isBoardAdmin } from '../supabase/queryHelpers/isBoardAdmin';
import { getAssurance } from '../supabase/queryHelpers/mfa';

/**
 * The gate every admin loader starts with (security plan S2a step 4). The database is the real
 * boundary — every admin policy asks `admin_session()`, which needs an aal2 session — so this
 * only decides where to send someone who would otherwise get an empty page:
 *
 * - signed out → `/login?reason=not_authenticated`
 * - an authenticator, session still at aal1 → `/to-faktor`. Asked before the admin probe: the
 *   database answers "not an admin" until the code is in, which would send a board member to
 *   Min side and from there out (migration 20261208233000).
 * - signed in, not an admin → `/medlemsportal?reason=not_admin`
 * - admin with no authenticator yet → `/to-faktor/oppsett`
 * - admin at aal2 → through, with the user
 *
 * `next` is where the 2FA pages send the admin afterwards.
 */
export async function requireAdminSession(next = '/styreportal'): Promise<User> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw redirect('/login?reason=not_authenticated');
  }

  await requireSecondFactorIfEnrolled(next);

  if (!(await isBoardAdmin())) {
    throw redirect('/medlemsportal?reason=not_admin');
  }

  const { currentLevel } = await getAssurance();
  if (currentLevel === 'aal2') return user;

  throw redirect(`/to-faktor/oppsett?neste=${encodeURIComponent(next)}`);
}

/**
 * Sends a signed-in session that owes its authenticator code to `/to-faktor`, then back to
 * `next`. Every loader that reads the signed-in person's data asks this first: until the code is
 * in, the database returns nothing for an account with a verified factor.
 */
export async function requireSecondFactorIfEnrolled(next: string): Promise<void> {
  const { currentLevel, nextLevel } = await getAssurance();
  if (currentLevel !== 'aal2' && nextLevel === 'aal2') {
    throw redirect(`/to-faktor?neste=${encodeURIComponent(safeNextPath(next))}`);
  }
}

/**
 * A `neste` value from the query string, accepted only when it is a path inside this app.
 * Anything else (`//evil.example`, `https://…`, `javascript:`) falls back to the board portal,
 * so the 2FA pages cannot be used as an open redirect.
 */
export function safeNextPath(value: string | null, fallback = '/styreportal'): string {
  if (value && /^\/(?![/\\])/.test(value) && !/[\\\s]/.test(value)) return value;
  return fallback;
}
