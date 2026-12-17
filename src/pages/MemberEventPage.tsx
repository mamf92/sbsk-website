import { useLoaderData } from 'react-router-dom';
import type { CalendarEventTypes } from '../sanity/queryHelpers/events';
import { EventPageRedesign } from '../components/sections/redesign/EventPageRedesign';

/**
 * An event as a member sees it: the event page with Spillbordet at the bottom. For a level 1
 * game night this is the only page there is (docs/plans/phase-7-spillbordet.md, §2.1).
 */
export default function MemberEventPage() {
  const { event } = useLoaderData() as { event: CalendarEventTypes };
  return <EventPageRedesign event={event} />;
}
