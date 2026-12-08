import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import AuthContext from './authContext';
import { supabase } from '../../supabase/client';
import { getProfile } from '../../supabase/queryHelpers/getProfile';
import type { Profile } from '../../supabase/queryHelpers/getProfile';
import { isBoardAdmin } from '../../supabase/queryHelpers/isBoardAdmin';
import { getAssurance } from '../../supabase/queryHelpers/mfa';

// supabase-js already persists the session (and the JWT it carries) in its own storage;
// `getSession()` below is the one source of truth for it. These are stale keys from a mirror
// this provider used to keep alongside that — a second copy of the JWT, the full profile
// (including a signed photo URL that expires), and a client-editable admin flag. None of it is
// written anymore (#95); this only clears out what a browser might still be holding from before.
function clearLegacyAuthStorage() {
  try {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    localStorage.removeItem('isAdmin');
  } catch {
    // Storage access can throw (private browsing, disabled storage) — nothing to clean up then.
  }
}

/**
 * Where a session that is not a whole sign-in yet has to go next, or null when it is whole.
 *
 * A password (or an emailed code) is the whole sign-in only for someone without a second
 * factor. Someone with a verified authenticator still owes the code (`/to-faktor`), and a board
 * member owes one even before they have set it up (`/to-faktor/oppsett`), because the board
 * portal only opens at aal2. Until then the header shows no name, role or portal link: the
 * database returns nothing to such a session either (migration 20261208233000).
 */
async function signInState(): Promise<{ pending: string | null; isAdmin: boolean }> {
  const { currentLevel, nextLevel } = await getAssurance();
  // Asked before anything else: with a factor and no code, even the admin probe stays unasked.
  if (currentLevel !== 'aal2' && nextLevel === 'aal2')
    return { pending: '/to-faktor', isAdmin: false };
  const isAdmin = await isBoardAdmin();
  if (isAdmin && currentLevel !== 'aal2') return { pending: '/to-faktor/oppsett', isAdmin: false };
  return { pending: null, isAdmin };
}

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [pendingSignInPath, setPendingSignInPath] = useState<string | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  // Every refresh is async and several can overlap (the first load, a sign-in, a code entered on
  // /to-faktor). Only the latest one may write state, or a slow aal1 answer could overwrite an
  // aal2 one.
  const latestRefresh = useRef(0);

  const isAuthenticated = !!token;

  const clearAuthState = useCallback(() => {
    setToken(null);
    setUser(null);
    setIsAdmin(false);
    setPendingSignInPath(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const run = ++latestRefresh.current;
    const isLatest = () => run === latestRefresh.current;

    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) {
      if (isLatest()) clearAuthState();
      return false;
    }

    // Fail closed: if the assurance level cannot be read, treat the sign-in as unfinished.
    const { pending, isAdmin: admin } = await signInState().catch(() => ({
      pending: '/to-faktor',
      isAdmin: false,
    }));
    if (pending) {
      if (isLatest()) {
        setToken(null);
        setUser(null);
        setIsAdmin(false);
        setPendingSignInPath(pending);
      }
      return false;
    }

    // Refetched rather than trusted from a cache — `user` never survives a reload on its own,
    // by design (#95).
    const profile = await getProfile(data.session.user.id).catch(() => null);
    if (!isLatest()) return true;
    setPendingSignInPath(null);
    setToken(data.session.access_token ?? null);
    setUser(profile);
    setIsAdmin(admin);
    return true;
  }, [clearAuthState]);

  const logout = async () => {
    latestRefresh.current++;
    await supabase.auth.signOut();
    clearAuthState();
  };

  useEffect(() => {
    clearLegacyAuthStorage();
    void refreshSession().finally(() => setAuthResolved(true));

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        latestRefresh.current++;
        clearAuthState();
        return;
      }
      // The first load already ran above.
      if (event === 'INITIAL_SESSION') return;
      // Deferred: supabase-js holds a lock while this callback runs, and the refresh calls back
      // into the client. Covers sign-in, the code raising the session to aal2, and refreshes.
      setTimeout(() => void refreshSession(), 0);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, [clearAuthState, refreshSession]);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        authResolved,
        pendingSignInPath,
        token,
        user,
        isAdmin,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
