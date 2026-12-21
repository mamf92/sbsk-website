import { type SanityImageSource } from '@sanity/image-url';
import { client } from '../client';
import type { PortableTextBlock } from 'sanity';
import {
  SIGNUP_PROJECTION,
  SPONSOR_PROJECTION,
  VENUE_PROJECTION,
  RELATED_POSTS_PROJECTION,
  type RelatedPostTypes,
  type SignupTypes,
  type SponsorTypes,
  type VenueTypes,
} from './fragments';

export interface EventScheduleEntryTypes {
  _key: string;
  label: string;
  startTime: Date;
  endTime: Date;
  location?: string;
}

export interface CalendarEventTypes {
  _id: string;
  title: string;
  content?: PortableTextBlock[];
  image?: SanityImageSource;
  eventStartTime: Date;
  eventEndTime: Date;
  category: 'spillkveld' | 'turnering' | 'annet';
  eventSlug?: string;
  location?: string;
  /** «Vis under Spesielle arrangementer»: a game night the board picked out for a poster. */
  highlight?: boolean;
  /** «Beskjed på forsiden»: a short line such as «Avlyst» shown on the new front page's hero. */
  frontPageNotice?: string;
  links?: { label: string; url: string }[];
  /** Whether the event has its own page at `/arrangementer/:slug` — a content decision, not
   *  something inferred from category or from having inline content. */
  hasDetailPage?: boolean;
  /** Where the row links, when it is not `/arrangementer/{eventSlug}`: a festival day's
   *  `/arrangementer/{slug}?dag=N`. Set in TypeScript, never by a query. */
  detailPath?: string;
  /** A row made from a festival day, not an event document: it has no RSVP of its own, since
   *  the festival's sign-up lives on its page. Set in TypeScript, never by a query. */
  festivalDay?: boolean;
  /** The festival a festival-day row belongs to, so the new pages can show the whole festival as
   *  one poster. Set in TypeScript, never by a query. */
  festival?: {
    slug: string;
    name: string;
    image?: SanityImageSource | null;
    series?: 'bgm' | 'annet';
  };
  /** Only the date is known (a festival day announced without hours): show no times. */
  allDay?: boolean;
  /** Falls back to the deprecated `signupUrl` field in the query. Rows carry only its method,
   *  link and dates, for the members' «Bli med» rule (`takesClubSignUp`). */
  signup?: SignupTypes | null;
  venue?: VenueTypes | null;
  showSponsors?: boolean;
  sponsors?: SponsorTypes[];
  pricingInfo?: PortableTextBlock[];
  programInfo?: PortableTextBlock[];
  schedule?: EventScheduleEntryTypes[];
  /** Detail page only. */
  relatedPosts?: RelatedPostTypes[];
}

// Fields every list/calendar row needs — including `hasDetailPage`, which decides whether the
// row links out at all. The richer detail-only fields (sponsors, pricing, schedule…) are only
// fetched by `EVENT_BY_SLUG_QUERY` below.
const EVENT_ROW_PROJECTION = `
  _id,
  title,
  content,
  image,
  eventStartTime,
  eventEndTime,
  category,
  "eventSlug": slug.current,
  location,
  links,
  hasDetailPage,
  highlight,
  frontPageNotice,
  "signup": select(
    defined(signup.method) => signup{ method, url, opens, closes },
    defined(signupUrl.url) => { "method": "lenke", "url": signupUrl.url }
  )
`;

const EVENTS_LIST_QUERY = `*[
  _type == "event" && eventEndTime >= now()
] | order(eventStartTime asc){
  ${EVENT_ROW_PROJECTION}
}`;

// The Kalender page needs past events too — its scope filter offers "Tidligere" and "Alle"
// alongside "Kommende", which `EVENTS_LIST_QUERY` cannot serve because it drops anything
// already finished. Ordered newest-first and capped so the archive cannot grow unbounded:
// the slice keeps the 200 most recent events, which is every upcoming one plus a deep
// backlog. The section re-sorts client-side, so the descending order here is not the
// display order.
const CALENDAR_EVENTS_QUERY = `*[
  _type == "event"
] | order(eventStartTime desc)[0...200]{
  ${EVENT_ROW_PROJECTION}
}`;

// The deprecated `signupUrl` field is read as a "lenke" sign-up when `signup` is empty, so
// nothing entered under it is lost.
//
// `hasDetailPage == true` is the guard that keeps a calendar-only event from getting a page:
// every event has a slug, so without it `/arrangementer/<any-slug>` would render one.
const EVENT_DETAIL_PROJECTION = `{
  _id,
  title,
  content,
  image,
  eventStartTime,
  eventEndTime,
  category,
  "eventSlug": slug.current,
  location,
  links,
  hasDetailPage,
  highlight,
  frontPageNotice,
  "signup": select(
    defined(signup.method) => signup${SIGNUP_PROJECTION},
    defined(signupUrl.url) => {
      "method": "lenke",
      "url": signupUrl.url,
      "label": { "nb": signupUrl.label }
    }
  ),
  venue${VENUE_PROJECTION},
  showSponsors,
  sponsors[]${SPONSOR_PROJECTION},
  pricingInfo,
  programInfo,
  schedule[]{ _key, label, startTime, endTime, location },
  ${RELATED_POSTS_PROJECTION}
}`;

export const EVENT_BY_SLUG_QUERY = `*[
  _type == "event"
  && slug.current == $slug
  && hasDetailPage == true
][0]${EVENT_DETAIL_PROJECTION}`;

/**
 * The member page of an event (`/medlemsportal/arrangementer/:id`, Spillbordet): every event,
 * level 1 game nights included, since the page sits behind the member sign-in. Not for the
 * public route: that keeps the `hasDetailPage` guard above.
 */
export const MEMBER_EVENT_BY_SLUG_QUERY = `{
  "event": *[_type == "event" && slug.current == $slug][0]${EVENT_DETAIL_PROJECTION},
  "festival": *[_type == "festival" && slug.current == $slug][0]{ _id }
}`;

export async function eventsListLoader() {
  const events = await client.fetch<CalendarEventTypes[]>(EVENTS_LIST_QUERY);
  if (!events) throw new Response('Events not found', { status: 404 });

  return { events };
}

/** Every event that has not ended, soonest first: the new front page's hero, ticker and posters. */
export async function upcomingEventsLoader(): Promise<CalendarEventTypes[]> {
  return (await client.fetch<CalendarEventTypes[] | null>(EVENTS_LIST_QUERY)) ?? [];
}

export async function calendarEventsLoader() {
  const events = await client.fetch<CalendarEventTypes[]>(CALENDAR_EVENTS_QUERY);
  // An empty archive is a legitimate state — the calendar renders its own empty copy — so
  // this resolves to `[]` rather than throwing the way the upcoming-only list does.
  return { events: events ?? [] };
}

// Bli medlem's «Mens du venter»: the one next game night that has not started yet (the note
// says «fra 17:00», so one already under way would be the wrong invitation). Uses the row
// projection so the result is an ordinary calendar row.
export const NEXT_GAME_NIGHT_QUERY = `*[
  _type == "event" && category == "spillkveld" && eventStartTime >= now()
] | order(eventStartTime asc)[0]{
  ${EVENT_ROW_PROJECTION}
}`;

/** The next game night, or `null` when none is in the calendar. */
export async function nextGameNightLoader(): Promise<CalendarEventTypes | null> {
  return (await client.fetch<CalendarEventTypes | null>(NEXT_GAME_NIGHT_QUERY)) ?? null;
}
