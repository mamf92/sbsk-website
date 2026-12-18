import { useEffect, useState } from 'react';
import { useLoaderData } from 'react-router-dom';
import MembershipApplicationSection from '../components/sections/MembershipApplicationSection';
import JoinViaSpondSection from '../components/sections/redesign/JoinViaSpondSection';
import { memberPortalEnabled } from '../utils/featureFlags';
import type { becomeAMemberLoader } from '../loaders/become-a-member-loader';
import type { CalendarEventTypes } from '../sanity/queryHelpers/events';

/** `/bli-medlem`: the application form once member sign-up is on; until then, how to join via Spond. */
export default function BecomeAMember() {
  const data = useLoaderData() as ReturnType<typeof becomeAMemberLoader> | undefined;
  const [nextGameNight, setNextGameNight] = useState<CalendarEventTypes | null>(null);
  // The loader hands over an unawaited promise so the form renders at once; the note fills in
  // whenever it lands (it is only shown after a submit).
  useEffect(() => {
    let current = true;
    data?.nextGameNight.then((event) => {
      if (current) setNextGameNight(event);
    });
    return () => {
      current = false;
    };
  }, [data]);
  if (memberPortalEnabled) {
    return <MembershipApplicationSection nextGameNight={nextGameNight} />;
  }
  return <JoinViaSpondSection />;
}
