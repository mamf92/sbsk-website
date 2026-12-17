import { useLoaderData } from 'react-router-dom';
import MessagesPanel from '../components/sections/AdminPortalSection/MessagesPanel';
import MembersSummary from '../components/sections/AdminPortalSection/MembersSummary';
import PosterPromptPanel from '../components/sections/AdminPortalSection/PosterPromptPanel';
import UpcomingEventsPanel from '../components/sections/AdminPortalSection/UpcomingEventsPanel';
import { InstallAppCard } from '../components/sections/InstallAppCard';
import { BOARD_INSTALL_COPY } from '../content/installCopy';
import type { adminOverviewLoader } from '../loaders/admin-portal-loaders';

export default function AdminOverview() {
  const { events, signups, signupsUnavailable, members, seasonStatus, messages } =
    useLoaderData<typeof adminOverviewLoader>();
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <UpcomingEventsPanel
        events={events}
        signups={signups}
        signupsUnavailable={signupsUnavailable}
      />
      <div className="flex flex-col gap-6">
        <MessagesPanel messages={messages} />
        <MembersSummary members={members} seasonStatus={seasonStatus} />
        <PosterPromptPanel />
        <InstallAppCard copy={BOARD_INSTALL_COPY} />
      </div>
    </div>
  );
}
