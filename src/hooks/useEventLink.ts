import { useContext } from 'react';
import AuthContext from './authContext/authContext';
import { eventLink } from '../utils/eventLinks';
import { memberPortalEnabled, redesignEnabled } from '../utils/featureFlags';

/**
 * `eventLink` that knows whether the visitor is a signed-in member: a member is sent to an
 * event's member page (Spillbordet) when the event has no public page. Reads the auth context
 * directly, so a component rendered without the provider (a unit test) gets visitor links.
 */
export function useEventLink(): typeof eventLink {
  const auth = useContext(AuthContext);
  const member = redesignEnabled && memberPortalEnabled && !!auth?.isAuthenticated && !!auth?.user;
  return (event, options) => eventLink(event, { member, ...options });
}
