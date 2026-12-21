import type { CalendarEventTypes } from '../sanity/queryHelpers/events';
import { calendarEventIcs } from './eventIcs';
import { buildIcs, buildIcsCalendar } from './ics';
import { eventIcsFileName } from './eventIcsFiles';

/** The subscription feed's file name, at the root of each build (`/kalender.ics`). */
export const CALENDAR_FEED_FILE = 'kalender.ics';

/** How far back the feed reaches: a subscriber keeps recent nights without a growing archive. */
const PAST_DAYS = 90;

/**
 * The club calendar as one subscribable .ics: every event (festival days included) that ended
 * within the last 90 days or is still to come. Entry UIDs match the per-event «Legg i
 * kalenderen» download, so an event someone downloaded is updated rather than duplicated once
 * they subscribe.
 */
function feedEntries(events: CalendarEventTypes[], siteUrl: string, now: Date) {
  const from = now.getTime() - PAST_DAYS * 86_400_000;
  return events
    .filter((event) => new Date(event.eventEndTime).getTime() >= from)
    .sort((a, b) => +new Date(a.eventStartTime) - +new Date(b.eventStartTime))
    .map((event) => calendarEventIcs(event, siteUrl));
}

export function buildCalendarFeed(
  events: CalendarEventTypes[],
  siteUrl: string,
  now = new Date(),
): string {
  const entries = feedEntries(events, siteUrl, now);
  return buildIcsCalendar(entries, {
    name: 'Stavanger Brettspillklubb',
    description: 'Spillkvelder, turneringer og festivaler i Stavanger Brettspillklubb.',
    refresh: 'PT12H',
  });
}

/** The feed's address for calendar apps: `webcal://` opens the subscribe dialog directly. */
export function calendarFeedUrls(siteUrl: string) {
  const https = new URL(CALENDAR_FEED_FILE, siteUrl).href;
  return {
    https,
    webcal: https.replace(/^https?:/, 'webcal:'),
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(
      https.replace(/^https?:/, 'webcal:'),
    )}`,
  };
}

/**
 * One .ics file per feed entry, each served from our own address. On iPhone a link to a real
 * `text/calendar` file is what opens Calendar's «Add» sheet: a file made in the page (a `blob:`
 * or `data:` link) only downloads, and fails outright in the installed app and in Chrome. Also
 * returns `index`, the ids that have a file, which the menu reads to know when it can link one.
 * Not under `kalender/`: GitHub Pages would then answer the `/kalender` route with a redirect.
 */
export function buildEventIcsFiles(
  events: CalendarEventTypes[],
  siteUrl: string,
  now = new Date(),
): { files: { fileName: string; source: string }[]; index: string } {
  const entries = feedEntries(events, siteUrl, now).filter((entry) => entry.uid);
  const files = entries.map((entry) => ({
    fileName: eventIcsFileName(entry.uid!),
    source: buildIcs(entry),
  }));
  return { files, index: JSON.stringify(entries.map((entry) => entry.uid)) };
}
