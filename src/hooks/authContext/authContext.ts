import { createContext, useContext } from 'react';
import type { Profile } from '../../supabase/queryHelpers/getProfile';

export interface AuthContextType {
  /**
   * True only for a whole sign-in: aal2, or a password/code sign-in by someone with no second
   * factor who is not on the board. Never true between the password and the authenticator code.
   */
  isAuthenticated: boolean;
  /**
   * A session exists but the sign-in is not finished: the page that finishes it (`/to-faktor` or
   * `/to-faktor/oppsett`). Null when signed out or fully signed in.
   */
  pendingSignInPath: string | null;
  /** False until the stored session has been read once. Until then, signed out is unknown. */
  authResolved: boolean;
  isAdmin: boolean;
  token: string | null;
  user: Profile | null;
  logout: () => void;
  refreshSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};

export default AuthContext;
