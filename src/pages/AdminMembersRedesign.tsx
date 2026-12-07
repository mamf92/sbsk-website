import { useLoaderData } from 'react-router-dom';
import AdminMembersSection from '../components/sections/AdminPortalSection/AdminMembersSection';
import ApplicationsPanel from '../components/sections/AdminPortalSection/ApplicationsPanel';
import type { adminMembersLoader } from '../loaders/admin-portal-loaders';

/** `/styreportal/medlemmer` in the new design (docs/plans/redesign-board-portal.md, decision 6). */
export default function AdminMembersRedesign() {
  const { members, seasonStatus, applications } = useLoaderData<typeof adminMembersLoader>();
  return (
    <div className="flex flex-col gap-8">
      <ApplicationsPanel applications={applications} look="paper" />
      <AdminMembersSection members={members} seasonStatus={seasonStatus} look="paper" />
    </div>
  );
}
