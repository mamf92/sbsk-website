import { useContext } from 'react';
import AuthContext from './authContext/authContext';
import { memberPortalEnabled } from '../utils/featureFlags';

/**
 * Whether a member is signed in, with the member portal on. Reads the auth context directly
 * rather than through `useAuth`, so a component rendered without the provider (a unit test, a
 * public page) answers false instead of throwing.
 */
export function useIsMember(): boolean {
  const auth = useContext(AuthContext);
  return memberPortalEnabled && !!auth?.isAuthenticated && !!auth?.user;
}
