import { useLoaderData, useParams } from 'react-router-dom';
import MessagesSection from '../components/sections/AdminPortalSection/MessagesSection';
import type { adminMessagesLoader } from '../loaders/admin-portal-loaders';

/** `/styreportal/meldinger` and `/styreportal/meldinger/:id` (docs/plans/board-inbox.md). */
export default function AdminMessages() {
  const { messages, notes, members, meId } = useLoaderData<typeof adminMessagesLoader>();
  const { id } = useParams();
  return (
    <MessagesSection
      messages={messages}
      notes={notes}
      members={members}
      meId={meId}
      selectedId={id}
    />
  );
}
