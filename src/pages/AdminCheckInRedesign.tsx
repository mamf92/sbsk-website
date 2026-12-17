import { useLoaderData } from 'react-router-dom';
import AdminCheckInSection from '../components/sections/AdminPortalSection/AdminCheckInSection';
import { AdminGameTablesPanel } from '../components/sections/AdminPortalSection/AdminGameTablesPanel';
import type { adminCheckInEventLoader } from '../loaders/admin-portal-loaders';
import { gameTablesEnabled } from '../utils/featureFlags';

/**
 * `/styreportal/innsjekk/:eventId` in the new design: door mode (decision 7), then the event's
 * Spillbordet tables, which exist in the new design only.
 */
export default function AdminCheckInRedesign() {
  const data = useLoaderData<typeof adminCheckInEventLoader>();
  // Keyed by event so moving between two events resets the optimistic state.
  return (
    <div className="flex flex-col gap-12">
      <AdminCheckInSection key={data.event._id} {...data} look="paper" />
      {gameTablesEnabled && (
        <AdminGameTablesPanel key={`bord-${data.event._id}`} event={data.event} />
      )}
    </div>
  );
}
