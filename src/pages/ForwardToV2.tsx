import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import RouteFallback from '../components/sections/RouteFallback';
import { v2Href } from '../utils/v2Address';

/**
 * A sign-in or member page the MVP does not have: sends the visitor to the same page under /v2/,
 * where the board and members sign in. A full page load, because /v2/ is another build.
 */
export default function ForwardToV2() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    window.location.replace(v2Href(pathname, search, hash));
  }, [pathname, search, hash]);
  return <RouteFallback screen />;
}
