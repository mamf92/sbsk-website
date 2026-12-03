import { useLocation } from 'react-router-dom';
import { redesignEnabled } from '../utils/featureFlags';

/**
 * Front page v1 (3 Dec 2026): the /redesign front page opened with `?v1`. The latest news post
 * («Forsidenyhet») stands beside the next event instead of the photo, and the newcomer steps and
 * the header's «Logg inn» are gone. A candidate for the first published version of the new site.
 */
export function useFrontPageV1(): boolean {
  const { pathname, search } = useLocation();
  return redesignEnabled && pathname === '/' && new URLSearchParams(search).has('v1');
}
