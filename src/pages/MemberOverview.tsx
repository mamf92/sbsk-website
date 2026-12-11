import { useLoaderData, useRouteLoaderData } from 'react-router-dom';
import BadgeGrid from '../components/sections/MemberPortalSection/BadgeGrid';
import { badgesEnabled, eventSignupEnabled } from '../utils/featureFlags';
import MemberEventsSection from '../components/sections/MemberPortalSection/MemberEventsSection';
import { MemberInstallCard } from '../components/sections/MemberPortalSection/MemberInstallCard';
import type { MemberOverviewData } from '../loaders/member-overview-loader';
import type { MemberPortalData } from '../loaders/member-portal-loader';

/** Min side's first tab: the member's sign-ups and suggestions, then their badges. */
export default function MemberOverview() {
  const data = useLoaderData() as MemberOverviewData;
  // Badges come with the band's data, which already counts them.
  const portal = useRouteLoaderData('member-portal') as MemberPortalData | undefined;
  return (
    <>
      {eventSignupEnabled && <MemberEventsSection {...data} />}
      {badgesEnabled && <BadgeGrid badges={portal?.badges ?? null} />}
      <MemberInstallCard />
    </>
  );
}
