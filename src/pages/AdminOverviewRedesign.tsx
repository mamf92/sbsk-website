import { useLoaderData } from 'react-router-dom';
import { BoardOverview } from '../components/sections/redesign/board/BoardOverview';
import type { adminOverviewLoader } from '../loaders/admin-portal-loaders';

/** `/styreportal` «Oversikt» in the new design. Same loader as today's tab. */
export default function AdminOverviewRedesign() {
  const { events, signups, signupsUnavailable, members, messages } =
    useLoaderData<typeof adminOverviewLoader>();
  return (
    <BoardOverview
      events={events}
      signups={signups}
      signupsUnavailable={signupsUnavailable}
      members={members}
      messages={messages}
    />
  );
}
