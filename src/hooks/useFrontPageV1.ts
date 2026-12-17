import { useLocation } from 'react-router-dom';
import { redesignEnabled } from '../utils/featureFlags';

/**
 * Front page v1 (3 Dec 2026): the /redesign front page opened with `?v1`, a candidate for the
 * first published version of the new site. Its hero (next event beside the latest news) is now
 * the default page's hero too (10 Dec 2026); what `?v1` still changes is that the newcomer steps
 * and the header's «Logg inn» are gone.
 */
export function useFrontPageV1(): boolean {
  const { pathname, search } = useLocation();
  return redesignEnabled && pathname === '/' && new URLSearchParams(search).has('v1');
}
