import { eventLink } from '../utils/eventLinks';
import { gameTablesEnabled, redesignEnabled } from '../utils/featureFlags';
import { useIsMember } from './useIsMember';

/**
 * `eventLink` that knows whether the visitor is a signed-in member: a member is sent to an
 * event's member page (Spillbordet) when the event has no public page. The member page is in
 * the new design only.
 */
export function useEventLink(): typeof eventLink {
  const member = useIsMember() && redesignEnabled && gameTablesEnabled;
  return (event, options) => eventLink(event, { member, ...options });
}
