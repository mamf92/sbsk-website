import { useLoaderData, useRouteLoaderData } from 'react-router-dom';
import { MemberOverviewRedesign as Overview } from '../components/sections/redesign/member/MemberOverviewRedesign';
import type { MemberOverviewData } from '../loaders/member-overview-loader';
import type { MemberPortalData } from '../loaders/member-portal-loader';

/** Min side's «Oversikt» tab (new design). */
export default function MemberOverviewRedesign() {
  const data = useLoaderData() as MemberOverviewData;
  const portal = useRouteLoaderData('member-portal') as MemberPortalData | undefined;
  return <Overview data={data} badges={portal?.badges ?? null} />;
}
