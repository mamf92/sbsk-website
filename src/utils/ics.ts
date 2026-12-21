export interface IcsEventInput {
  title: string;
  description?: string;
  location?: string;
  start: Date;
  end: Date;
  url?: string;
  /** A stable id, for entries a title and start time cannot tell apart (festival sessions). */
  uid?: string;
  /** `YYYY-MM-DD` for an all-day entry, written as a date rather than as `start`/`end` times. */
  allDayDate?: string;
  /** Last day, inclusive, for an all-day entry that spans several days. Defaults to `allDayDate`. */
  allDayEndDate?: string;
}

/** The day after a `YYYY-MM-DD` date, as `YYYYMMDD`: an all-day DTEND is exclusive. */
function nextIcsDate(date: string): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10).replace(/-/g, '');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * RFC 5545 §3.1: a content line longer than 75 octets continues on the next line after CRLF and
 * one space. Counted in UTF-8 bytes, and never split inside a character (æ, ø, å are two bytes).
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    // The first line holds 75 octets; continuation lines 74 after their leading space.
    if (bytes + size > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

function toIcsUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

// A stable-enough UID: the start time plus a slug of the title, so re-downloading the same
// event's .ics twice updates one calendar entry instead of duplicating it.
function icsUid(title: string, start: Date): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${start.getTime()}-${slug || 'arrangement'}@sbsk.no`;
}

function vevent(event: IcsEventInput, stamp: string): string[] {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${event.uid ? `${event.uid}@sbsk.no` : icsUid(event.title, event.start)}`,
    `DTSTAMP:${stamp}`,
    ...(event.allDayDate
      ? [
          `DTSTART;VALUE=DATE:${event.allDayDate.replace(/-/g, '')}`,
          `DTEND;VALUE=DATE:${nextIcsDate(event.allDayEndDate ?? event.allDayDate)}`,
        ]
      : [`DTSTART:${toIcsUtc(event.start)}`, `DTEND:${toIcsUtc(event.end)}`]),
    `SUMMARY:${escapeIcsText(event.title)}`,
  ];
  if (event.description) lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
  if (event.location) lines.push(`LOCATION:${escapeIcsText(event.location)}`);
  if (event.url) lines.push(`URL:${escapeIcsText(event.url)}`);
  lines.push('END:VEVENT');
  return lines;
}

/** What a subscribed calendar shows as its name, and how often apps should fetch it again. */
export interface IcsFeedOptions {
  name: string;
  description?: string;
  /** ISO 8601 duration, e.g. `PT12H`. Without it, the file only names its calendar. */
  refresh?: string;
}

/**
 * Builds a minimal RFC 5545 .ics document holding every event given, e.g. a festival's
 * programme. `feed` makes it a subscription: a calendar name and a refresh interval
 * (RFC 7986, plus the `X-` names Google and Outlook read).
 */
export function buildIcsCalendar(events: IcsEventInput[], feed?: IcsFeedOptions): string {
  const stamp = toIcsUtc(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Stavanger Brettspillklubb//SBSK Website//NO',
    'CALSCALE:GREGORIAN',
    // Apple Calendar and Outlook import a file without a METHOD less reliably.
    'METHOD:PUBLISH',
    ...(feed
      ? [
          `NAME:${escapeIcsText(feed.name)}`,
          `X-WR-CALNAME:${escapeIcsText(feed.name)}`,
          ...(feed.description
            ? [
                `DESCRIPTION:${escapeIcsText(feed.description)}`,
                `X-WR-CALDESC:${escapeIcsText(feed.description)}`,
              ]
            : []),
          'X-WR-TIMEZONE:Europe/Oslo',
          ...(feed.refresh
            ? [`REFRESH-INTERVAL;VALUE=DURATION:${feed.refresh}`, `X-PUBLISHED-TTL:${feed.refresh}`]
            : []),
        ]
      : []),
    ...events.flatMap((event) => vevent(event, stamp)),
    'END:VCALENDAR',
  ];
  // RFC 5545 requires CRLF after every line, the last included, and lines of at most 75 octets.
  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
}

/** Builds a minimal RFC 5545 .ics document for a single event. */
export function buildIcs(event: IcsEventInput): string {
  return buildIcsCalendar([event]);
}

function icsText(event: IcsEventInput | IcsEventInput[]): string {
  return Array.isArray(event) ? buildIcsCalendar(event) : buildIcs(event);
}

/** Triggers a browser download of the event as a .ics file. Browser-only. */
export function downloadIcs(
  event: IcsEventInput | IcsEventInput[],
  filename = 'arrangement.ics',
  fileUrl?: string,
): void {
  // The prebuilt file on our site, when there is one: a real file with the right type, which
  // iPhone browsers save as a calendar file rather than as an unnamed download.
  if (fileUrl) {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }
  const blob = new Blob([icsText(event)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoked on the next tick: some browsers (Firefox, older Safari) read the blob after
  // `click()` returns, and an object URL revoked at once gives them an empty download.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Hands the event to the system calendar. On iPhone and iPad a download (`<a download>`) only
 * saves the file to Files. What opens Calendar's «Add» sheet is Safari opening a real
 * `text/calendar` file from a web address, so `fileUrl`, the event's prebuilt file on our own
 * site, is used whenever there is one:
 * - Safari and the installed app open it as a page, which shows the sheet.
 * - Other iPhone browsers (Chrome, Firefox) and in-app browsers (Facebook, Instagram) cannot pass
 *   a file to Calendar, so they get the same file as `webcal://`, which Calendar opens itself
 *   and offers to subscribe to. The event then sits in a small calendar of its own.
 * Without a prebuilt file, Safari opens one made in the page, which works in Safari only.
 * Elsewhere this is the plain download: no computer browser can open a calendar app directly.
 * Browser-only.
 */
export function openInAppleCalendar(
  event: IcsEventInput | IcsEventInput[],
  filename = 'arrangement.ics',
  fileUrl?: string,
): void {
  if (!isIosLike()) {
    downloadIcs(event, filename);
    return;
  }
  if (fileUrl) {
    if (isIosSafariOrInstalledApp()) window.location.assign(fileUrl);
    else handToSafari(fileUrl);
    return;
  }
  const blob = new Blob([icsText(event)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.location.assign(url);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** How long to wait for Safari to take over before falling back to a subscription. */
export const SAFARI_HANDOFF_MS = 2500;

/**
 * Other iPhone browsers cannot pass a single event to Calendar: only Safari can. So the file is
 * first sent to Safari with `x-safari-https://`, which iOS opens in Safari, where Calendar's
 * «Add» sheet appears for this one event. The scheme is not documented by Apple and some apps
 * block it (Instagram), so if this page is still in front after a moment, the same file goes
 * out as `webcal://`, which Calendar offers to subscribe to.
 */
function handToSafari(fileUrl: string): void {
  let left = false;
  const leave = () => {
    left = true;
  };
  document.addEventListener('visibilitychange', leave, { once: true });
  window.addEventListener('pagehide', leave, { once: true });
  window.addEventListener('blur', leave, { once: true });
  window.location.assign(fileUrl.replace(/^https?:/, 'x-safari-https:'));
  setTimeout(() => {
    document.removeEventListener('visibilitychange', leave);
    window.removeEventListener('pagehide', leave);
    window.removeEventListener('blur', leave);
    if (!left && document.visibilityState === 'visible') {
      window.location.assign(fileUrl.replace(/^https?:/, 'webcal:'));
    }
  }, SAFARI_HANDOFF_MS);
}

/**
 * On an iPhone or iPad: Safari itself, or this site installed on the home screen. Not Chrome,
 * Firefox, Edge or Opera (their own tokens), nor an app's built-in browser, which leaves out
 * Safari's `Safari/` token or adds its own (Facebook's `FBAN`, Instagram, Google's `GSA`).
 */
export function isIosSafariOrInstalledApp(): boolean {
  if (typeof navigator === 'undefined') return false;
  const standalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches);
  if (standalone) return true;
  const ua = navigator.userAgent;
  return (
    /Safari\//.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|Line\//.test(
      ua,
    )
  );
}

/** An Android phone's own browser, not an app's built-in one (`; wv)`), which cannot open apps. */
export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /Android/.test(ua) && !/; wv\)|FBAN|FBAV|FB_IAB|Instagram/.test(ua);
}

/** iPhone, iPad, and iPadOS pretending to be a Mac (it reports touch points, a Mac does not). */
export function isIosLike(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}
