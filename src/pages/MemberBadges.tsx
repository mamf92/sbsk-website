import { useRouteLoaderData } from 'react-router-dom';
import { BadgeCollection } from '../components/sections/redesign/member/BadgeCollection';
import type { MemberPortalData } from '../loaders/member-portal-loader';

/** Min side's «Merker» tab (new design). The badges come with the band's data. */
export default function MemberBadges() {
  const portal = useRouteLoaderData('member-portal') as MemberPortalData | undefined;
  return <BadgeCollection badges={portal?.badges ?? null} />;
}
