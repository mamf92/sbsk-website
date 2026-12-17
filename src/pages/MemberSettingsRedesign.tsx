import { useRouteLoaderData } from 'react-router-dom';
import { MemberSettingsRedesign as Settings } from '../components/sections/redesign/member/MemberSettingsRedesign';
import type { MemberPortalData } from '../loaders/member-portal-loader';

/** Min side's «Innstillinger» tab (new design). */
export default function MemberSettingsRedesign() {
  const { profile } = useRouteLoaderData('member-portal') as MemberPortalData;
  return <Settings profile={profile} />;
}
