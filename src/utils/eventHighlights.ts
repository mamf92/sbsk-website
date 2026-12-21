import { signupState } from './signup';
import type { SanityImageSource } from '@sanity/image-url';
import type { CalendarEventTypes } from '../sanity/queryHelpers/events';
import { eventDetailPath } from './eventLinks';
import { clockTime, osloDaysBetween } from './eventDateFormat';

/**
 * Which events the new front page and calendar treat as routine and which as «special».
 *
 * The club's rhythm is a game night every other Thursday plus a handful of special events a
 * season. The new pages show the routine as a row of dates and give the special ones a poster,
 * so this one rule decides which is which. Keep every page on it, or a julespillkveld could be a
 * poster on the front page and a plain date on the calendar.
 */

/** Events that have not ended at `now`, soonest first. */
export function upcomingEvents(events: CalendarEventTypes[], now: Date): CalendarEventTypes[] {
  return events
    .filter((event) => new Date(event.eventEndTime).getTime() >= now.getTime())
    .sort((a, b) => new Date(a.eventStartTime).getTime() - new Date(b.eventStartTime).getTime());
}

/** A plain game night: category «spillkveld», and not a day of a festival. */
export function isGameNight(event: CalendarEventTypes): boolean {
  return event.category === 'spillkveld' && !event.festivalDay;
}

/**
 * Special: a festival day, a tournament or «annet» event, or a game night the board ticked
 * «Vis under Spesielle arrangementer» on (a themed night such as Julespillkveld). An image or
 * an own page does not make a game night special: the board gives ordinary nights images too
 * (Dec 2026), and then every night became a poster.
 */
export function isSpecialEvent(event: CalendarEventTypes): boolean {
  if (event.festivalDay) return true;
  if (event.category !== 'spillkveld') return true;
  return !!event.highlight;
}

/** The next game night that has not ended, or else the next event of any kind. */
export function nextGameNight(events: CalendarEventTypes[], now: Date): CalendarEventTypes | null {
  const upcoming = upcomingEvents(events, now);
  return upcoming.find(isGameNight) ?? upcoming[0] ?? null;
}

/** «i kveld», «i dag», «i morgen», «om 6 dager»: how far away a start is, in Oslo days. */
export function countdownLabel(start: Date, now: Date): string {
  const days = osloDaysBetween(now, start);
  if (days <= 0) return Number(clockTime(start).slice(0, 2)) >= 16 ? 'i kveld' : 'i dag';
  if (days === 1) return 'i morgen';
  return `om ${days} dager`;
}

export type HighlightKind = 'festival' | 'turnering' | 'annet' | 'spillkveld';

/** One poster: a special event, or a whole festival folded into one. */
export interface Highlight {
  key: string;
  kind: HighlightKind;
  title: string;
  start: Date;
  end: Date;
  /** Only dates are known: the poster shows «Hele dagen» rather than 00:00–23:59. */
  allDay?: boolean;
  location?: string;
  /** Where the poster links; null when the event has no page. */
  href: string | null;
  /** The editor's image, if any. The poster falls back to house art by kind. */
  image: SanityImageSource | null;
  /** The event document behind it, for sign-up. Absent for a festival. */
  event?: CalendarEventTypes;
  /** The poster's tag when it is not the kind's own: Board Game Masters is a «Turnering». */
  label?: string;
}

/**
 * The special events from `now` on, as posters, soonest first. A festival's days fold into one
 * poster spanning its first to last day and linking to the festival page.
 */
export function eventHighlights(events: CalendarEventTypes[], now: Date): Highlight[] {
  const out: Highlight[] = [];
  const festivals = new Map<string, Highlight>();
  for (const event of upcomingEvents(events, now).filter(isSpecialEvent)) {
    const start = new Date(event.eventStartTime);
    const end = new Date(event.eventEndTime);
    if (event.festivalDay && event.festival) {
      const existing = festivals.get(event.festival.slug);
      if (existing) {
        if (end > existing.end) existing.end = end;
        existing.allDay = existing.allDay && !!event.allDay;
        continue;
      }
      const highlight: Highlight = {
        key: `festival:${event.festival.slug}`,
        kind: 'festival',
        title: event.festival.name,
        start,
        end,
        allDay: !!event.allDay,
        location: event.location,
        href: `/arrangementer/${event.festival.slug}`,
        image: event.festival.image ?? null,
        label: festivalLabel(event.festival.series),
      };
      festivals.set(event.festival.slug, highlight);
      out.push(highlight);
      continue;
    }
    out.push({
      key: event._id,
      kind: event.category,
      title: event.title,
      start,
      end,
      allDay: !!event.allDay,
      location: event.location,
      href: eventDetailPath(event),
      image: event.image ?? null,
      event,
    });
  }
  return out;
}

/**
 * Whether a member signs up to this event with the club's own «Bli med». Only where there is no
 * other way in (drop-in, or no sign-up set): an event with Spond or a link has one way to sign
 * up, the same for everyone (Martin, 27 Nov 2026). A festival day has no RSVP of its own.
 */
export function takesClubSignUp(event: CalendarEventTypes, now: Date): boolean {
  if (event.festivalDay) return false;
  const state = signupState(event.signup, now);
  return state === 'dropIn' || state === 'none';
}

/**
 * The label a poster or row carries for its kind. A multi-day event («Storarrangement» in the
 * Studio, `festival` in code) is never called «Festival» on the site: the club says
 * «turnering» (Martin, 21 Dec 2026). Board Game Masters is a «Turnering», any other
 * multi-day event is «Annet».
 */
export function festivalLabel(series: 'bgm' | 'annet' | undefined): string {
  return series === 'bgm' ? KIND_LABEL.turnering : KIND_LABEL.annet;
}

export const KIND_LABEL: Record<HighlightKind, string> = {
  festival: 'Turnering',
  turnering: 'Turnering',
  annet: 'Annet',
  spillkveld: 'Spillkveld',
};

/** The third fact on a poster for a visitor: what they need to know about coming. */
export function visitorAttendance(highlight: Highlight): string {
  if (highlight.kind === 'festival') return 'Program';
  if (highlight.kind === 'spillkveld') return 'Åpent for alle';
  return 'Påmelding';
}
