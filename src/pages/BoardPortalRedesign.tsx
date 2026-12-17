import { Suspense } from 'react';
import { Outlet, useLoaderData, useMatch } from 'react-router-dom';
import AdminNav from '../components/sections/AdminPortalSection/AdminNav';
import { BoardBand } from '../components/sections/redesign/board/BoardBand';
import RouteFallback from '../components/sections/RouteFallback';
import type { boardBandLoader } from '../loaders/admin-portal-loaders';

/**
 * `/styreportal` in the new design (docs/plans/redesign-board-portal.md): the club's band, the
 * same four tabs, and the tab under them. At the door the band shrinks to one line.
 */
export default function BoardPortalRedesign() {
  const data = useLoaderData<typeof boardBandLoader>();
  const atTheDoor = useMatch('/styreportal/innsjekk/*') !== null;
  return (
    <div className="dark:bg-darkestblue text-darkestblue min-h-[60vh] bg-white dark:text-white">
      <BoardBand {...data} compact={atTheDoor} />
      <AdminNav newMessages={data.newMessages ?? 0} />
      <div className="max-w-content mx-auto w-full px-4 py-8 lg:py-10">
        {/* The tabs are their own chunks; without this boundary a cold load of one would
            suspend up to the app shell and blank the band above. */}
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
