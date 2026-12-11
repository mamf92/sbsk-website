import { redirect, type LoaderFunctionArgs } from 'react-router-dom';
import { client } from '../sanity/client';
import { MEMBER_EVENT_BY_SLUG_QUERY, type CalendarEventTypes } from '../sanity/queryHelpers/events';
import { requireMember } from './requireMember';

/**
 * `/medlemsportal/arrangementer/:id`: an event's page for members, with Spillbordet at the
 * bottom (docs/plans/phase-7-spillbordet.md). Every event has one, the level 1 game nights that
 * have no public page included. Non-members are sent to sign in, as on every member route.
 * A festival has its own public page, which carries Spillbordet per day, so it goes there.
 */
export async function memberEventLoader({ params }: LoaderFunctionArgs) {
  const slug = params.id;
  if (!slug) throw new Response('Missing slug', { status: 400 });
  await requireMember(`/medlemsportal/arrangementer/${encodeURIComponent(slug)}`);

  const result = await client.fetch<{
    event: CalendarEventTypes | null;
    festival: { _id: string } | null;
  }>(MEMBER_EVENT_BY_SLUG_QUERY, { slug });

  if (result?.festival) throw redirect(`/arrangementer/${encodeURIComponent(slug)}`);
  if (!result?.event) throw new Response('Not found', { status: 404 });
  return { event: result.event };
}
