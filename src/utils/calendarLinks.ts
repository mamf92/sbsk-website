import type { IcsEventInput } from './ics';

// Google and Outlook put the whole event in the URL, so keep a long programme text from making
// a link the browser or the server refuses.
const MAX_DESCRIPTION = 1000;

function details(event: IcsEventInput): string {
  const text = [event.description, event.url].filter(Boolean).join('\n\n');
  return text.length > MAX_DESCRIPTION ? `${text.slice(0, MAX_DESCRIPTION - 1)}…` : text;
}

function compactUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

/** The day after a `YYYY-MM-DD` date, as `YYYY-MM-DD`: an all-day end is exclusive. */
function nextDay(date: string): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

/** Google Calendar's «new event» page, filled in. Opens in a tab; the person picks the account. */
export function googleCalendarUrl(event: IcsEventInput): string {
  const dates = event.allDayDate
    ? `${event.allDayDate.replace(/-/g, '')}/${nextDay(event.allDayEndDate ?? event.allDayDate).replace(/-/g, '')}`
    : `${compactUtc(event.start)}/${compactUtc(event.end)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates,
    ctz: 'Europe/Oslo',
  });
  const body = details(event);
  if (body) params.set('details', body);
  if (event.location) params.set('location', event.location);
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Outlook on the web's compose-event deep link (outlook.com; work accounts are redirected). */
export function outlookCalendarUrl(event: IcsEventInput): string {
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
  });
  if (event.allDayDate) {
    params.set('startdt', event.allDayDate);
    params.set('enddt', nextDay(event.allDayEndDate ?? event.allDayDate));
    params.set('allday', 'true');
  } else {
    params.set('startdt', event.start.toISOString().replace(/\.\d{3}Z$/, 'Z'));
    params.set('enddt', event.end.toISOString().replace(/\.\d{3}Z$/, 'Z'));
  }
  const body = details(event);
  if (body) params.set('body', body);
  if (event.location) params.set('location', event.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`;
}

/**
 * The same Google link, for an Android phone's browser: an Android intent that opens the Google
 * Calendar app's new-event screen when the app is installed, and Google's web page when it is
 * not (Chrome then follows `browser_fallback_url`). This is how the widely used
 * add-to-calendar-button library hands Google links to the app.
 */
export function googleCalendarAndroidUrl(webUrl: string): string {
  return (
    `intent://${webUrl.replace(/^https:\/\//, '')}` +
    '#Intent;scheme=https;package=com.google.android.calendar;' +
    `S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
  );
}
