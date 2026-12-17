import { useLoaderData, useSearchParams } from 'react-router-dom';
import { SignInPageRedesign } from '../components/sections/redesign/member/SignInPageRedesign';
import type { Profile } from '../supabase/queryHelpers/getProfile';

/** `/lag-medlemsprofil` in the new design. Same loader as today's page. */
export default function RegisterRedesign() {
  const { profile } = useLoaderData() as { profile: Profile | null };
  const [searchParams] = useSearchParams();
  return <SignInPageRedesign kind="register" profile={profile} next={searchParams.get('neste')} />;
}
