import type {
  FestivalDayTypes,
  FestivalSessionTypes,
  FestivalTypes,
  SessionFormat,
  FestivalCalendarTypes,
} from '../sanity/queryHelpers/festivals';
import type { CalendarEventTypes } from '../sanity/queryHelpers/events';
import { TIME_ZONE, formatDateRange, formatDayLong, osloDateKey } from './eventDateFormat';
import type { IcsEventInput } from './ics';
import type { Locale } from './locale';
import { pickLocale } from '../i18n/pickLocale';

/* -------------------------------------------------------------------------- */
/* Oslo wall-clock times to instants                                           */
/* -------------------------------------------------------------------------- */

// Built once: a programme of a hundred sessions converts several hundred times per render.
const wallClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** Minutes Oslo is ahead of UTC at `instant` (60 in winter, 120 in summer). */
function osloOffsetMinutes(instant: Date): number {
  const parts = wallClock.formatToParts(instant);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return Math.round((asUtc - instant.getTime()) / 60000);
}

/**
 * The instant at which an Oslo wall clock shows `hhmm` on `date` ("YYYY-MM-DD"). Looks the
 * offset up for that date, so it is right on both sides of a summer-time change.
 */
export function osloTime(date: string, hhmm: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = hhmm.split(':').map(Number);
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  // Two passes: the offset at the first guess may differ from the offset at the answer.
  let instant = guess - osloOffsetMinutes(new Date(guess)) * 60000;
  instant = guess - osloOffsetMinutes(new Date(instant)) * 60000;
  return new Date(instant);
}

/** "2027-01-30" for "2027-01-29": the next calendar date, independent of any zone. */
function nextDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/**
 * A start and end wall-clock time on `date` as instants. An end at or before the start runs
 * past midnight («22:00–02:00»), so it lands on the next day rather than before the start.
 */
function span(date: string, start: string, end: string): { start: Date; end: Date } {
  const from = osloTime(date, start);
  let to = osloTime(date, end);
  if (to.getTime() <= from.getTime()) to = osloTime(nextDate(date), end);
  return { start: from, end: to };
}

export function sessionDateTimes(
  day: Pick<FestivalDayTypes, 'date'>,
  session: Pick<FestivalSessionTypes, 'start' | 'end'>,
): { start: Date; end: Date } {
  return span(day.date, session.start, session.end);
}

/** The sessions that have both times. The rest are not shown, exported or counted yet. */
export function scheduledSessions(day: Pick<FestivalDayTypes, 'sessions'>): FestivalSessionTypes[] {
  return (day.sessions ?? []).filter((session) => session.start && session.end);
}

/**
 * When the day runs, as instants: its opening hours when both are set, else from its first
 * session to its last (so a night past midnight still counts as its day), else null for a day
 * announced with its date only.
 */
export function dayDateTimes(
  day: Pick<FestivalDayTypes, 'date' | 'opens' | 'closes' | 'sessions'>,
): { start: Date; end: Date } | null {
  if (day.opens && day.closes) return span(day.date, day.opens, day.closes);
  const spans = scheduledSessions(day).map((session) => sessionDateTimes(day, session));
  if (spans.length === 0) return null;
  return {
    start: new Date(Math.min(...spans.map((s) => s.start.getTime()))),
    end: new Date(Math.max(...spans.map((s) => s.end.getTime()))),
  };
}

/* -------------------------------------------------------------------------- */
/* Programme helpers                                                           */
/* -------------------------------------------------------------------------- */

/**
 * The day to open on: the one whose doors are open now (a night that runs past midnight still
 * counts as its own day), else today by the Oslo date, else the first day.
 */
export function defaultDayIndex(festival: Pick<FestivalTypes, 'days'>, now: Date): number {
  const days = festival.days ?? [];
  const time = now.getTime();
  const open = days.findIndex((day) => {
    const hours = dayDateTimes(day);
    return !!hours && hours.start.getTime() <= time && time < hours.end.getTime();
  });
  if (open !== -1) return open;
  const today = osloDateKey(now);
  const index = days.findIndex((day) => day.date === today);
  return index === -1 ? 0 : index;
}

/**
 * Which sessions are on now, and which one starts next, for the «Nå / Neste» markers. Only
 * meaningful while the day runs: before it opens and after its last session both are empty, and
 * a session past midnight still counts.
 */
export function nowAndNext(
  day: FestivalDayTypes,
  now: Date,
): { nowKeys: string[]; nextKey?: string } {
  const time = now.getTime();
  const hours = dayDateTimes(day);
  // Before the doors open, nothing is "next" yet: the day has not started.
  if (hours && time < hours.start.getTime()) return { nowKeys: [] };
  if (!hours && day.date !== osloDateKey(now)) return { nowKeys: [] };
  const sessions = scheduledSessions(day).map((session) => ({
    session,
    ...sessionDateTimes(day, session),
  }));
  const nowKeys = sessions
    .filter(({ start, end }) => start.getTime() <= time && time < end.getTime())
    .map(({ session }) => session._key);
  const upcoming = sessions
    .filter(({ start }) => start.getTime() > time)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  return { nowKeys, nextKey: upcoming[0]?.session._key };
}

/**
 * Sessions grouped under their start time, in time order, rooms sorted within a group. The
 * room order lives here (Norwegian collation, so «Øvre sal» sorts last), not in the query.
 */
export function groupByStart(
  sessions: FestivalSessionTypes[],
): { start: string; sessions: FestivalSessionTypes[] }[] {
  const groups = new Map<string, FestivalSessionTypes[]>();
  const sorted = [...sessions]
    .filter((session) => session.start)
    .sort(
      (a, b) => a.start.localeCompare(b.start) || (a.room ?? '').localeCompare(b.room ?? '', 'nb'),
    );
  for (const session of sorted) {
    const group = groups.get(session.start);
    if (group) group.push(session);
    else groups.set(session.start, [session]);
  }
  return [...groups].map(([start, list]) => ({ start, sessions: list }));
}

/* -------------------------------------------------------------------------- */
/* Identifiers shared with the members and Vipps phases                        */
/* -------------------------------------------------------------------------- */

/**
 * Where a sign-up inside a festival points: `{dayKey}` for a whole day, `{dayKey}/{sessionKey}`
 * for one session. Sanity keys are only unique within one array, so a bare session key could
 * repeat across days; the path cannot. Used as `event_registrations.session_id`.
 */
export function festivalScopeId(dayKey: string, sessionKey?: string): string {
  if (!dayKey || dayKey.includes('/') || sessionKey?.includes('/')) {
    throw new Error('Sanity keys never contain "/"');
  }
  return sessionKey ? `${dayKey}/${sessionKey}` : dayKey;
}

export function parseFestivalScopeId(
  scopeId: string | null,
): { dayKey: string; sessionKey?: string } | null {
  if (!scopeId) return null;
  const parts = scopeId.split('/');
  if (parts.length > 2 || parts.some((part) => !part)) return null;
  return parts.length === 2 ? { dayKey: parts[0], sessionKey: parts[1] } : { dayKey: parts[0] };
}

/* -------------------------------------------------------------------------- */
/* Calendar export                                                             */
/* -------------------------------------------------------------------------- */

function venueLine(venue: FestivalDayTypes['venue']): string | undefined {
  return [venue?.name, venue?.address].filter(Boolean).join(', ') || undefined;
}

/**
 * One festival day as a single calendar entry, for the add-to-calendar button on its day card:
 * timed by its hours, or all day when only the date is known. Same UID as `festivalIcs`'s entry
 * for a day without a programme, so the two downloads update rather than duplicate each other.
 */
export function festivalDayIcs(
  festival: Pick<FestivalTypes, '_id' | 'venue'>,
  day: FestivalDayTypes,
  title: string,
  url?: string,
): IcsEventInput {
  const hours = dayDateTimes(day);
  return {
    ...(hours ?? {
      start: osloTime(day.date, '00:00'),
      end: osloTime(nextDate(day.date), '00:00'),
    }),
    allDayDate: hours ? undefined : day.date,
    title,
    location: venueLine(day.venue) ?? venueLine(festival.venue),
    url,
    uid: `${festival._id}-${day._key}`,
  };
}

/**
 * The whole festival as ONE all-day entry from its first to its last day. Google Calendar and
 * Outlook take a single event in a link, so a programme of many sessions cannot go there as it
 * is; this is what they get instead. Apple Calendar and the .ics keep the full programme.
 */
export function festivalSpan(
  festival: FestivalTypes,
  locale: Locale,
  url?: string,
): IcsEventInput | undefined {
  const dates = (festival.days ?? []).map((day) => day.date).sort();
  if (dates.length === 0) return undefined;
  const first = dates[0];
  const last = dates[dates.length - 1];
  return {
    title: pickLocale(festival.title, locale)?.value ?? 'Board Game Masters',
    start: osloTime(first, '00:00'),
    end: osloTime(nextDate(last), '00:00'),
    allDayDate: first,
    allDayEndDate: last,
    location: venueLine(festival.venue),
    url,
    uid: `${festival._id}-span`,
  };
}

/**
 * Every session of a festival as calendar entries, for the programme's .ics download. A day with
 * no sessions but opening hours becomes one entry for the day. UIDs are built from the Sanity
 * keys, so downloading again after the programme changes updates entries instead of adding them.
 */
export function festivalIcs(
  festival: FestivalTypes,
  locale: Locale,
  url?: string,
): IcsEventInput[] {
  const name = pickLocale(festival.title, locale)?.value ?? 'Board Game Masters';
  const entries: IcsEventInput[] = [];
  for (const day of festival.days ?? []) {
    const location = venueLine(day.venue) ?? venueLine(festival.venue);
    const sessions = scheduledSessions(day);
    if (sessions.length === 0) {
      // A day with no programme yet is still a day of the festival: timed by its hours, or
      // all day when only the date is known, as its calendar row on the site is.
      const hours = dayDateTimes(day);
      entries.push({
        ...(hours ?? {
          start: osloTime(day.date, '00:00'),
          end: osloTime(nextDate(day.date), '00:00'),
        }),
        allDayDate: hours ? undefined : day.date,
        title: name,
        location,
        url,
        uid: `${festival._id}-${day._key}`,
      });
      continue;
    }
    for (const session of sessions) {
      const title = pickLocale(session.title, locale)?.value ?? session.game?.name;
      entries.push({
        ...sessionDateTimes(day, session),
        title: title ? `${title} · ${name}` : name,
        description: pickLocale(session.description, locale)?.value,
        location:
          session.room && location ? `${session.room}, ${location}` : (session.room ?? location),
        url,
        uid: `${festival._id}-${day._key}-${session._key}`,
      });
    }
  }
  return entries;
}

/** Midday on a festival date, as an instant: safe to format as that date in Oslo. */
export function festivalDate(date: string): Date {
  return osloTime(date, '12:00');
}

/** The formats present on a day, in the order the Studio lists them. */
export function formatsOf(sessions: FestivalSessionTypes[]): SessionFormat[] {
  const present = new Set(sessions.map((session) => session.format).filter(Boolean));
  return SESSION_FORMAT_ORDER.filter((format) => present.has(format));
}

const SESSION_FORMAT_ORDER: SessionFormat[] = [
  'turnering',
  'finale',
  'laer-a-spille',
  'fri-spilling',
  'demo',
  'pause',
  'annet',
];

/** The festival's Norwegian name, for the Norwegian-only calendar and home page. */
export function festivalNameNb(title: { nb?: string } | undefined): string {
  return title?.nb?.trim() || 'Board Game Masters';
}

/** «fredag 29. januar» for a one-day festival, else the range. Null without both dates. */
export function festivalDateLabel(
  startDate: string | undefined,
  endDate: string | undefined,
  locale: Locale,
): string | null {
  if (!startDate || !endDate) return null;
  return startDate === endDate
    ? formatDayLong(festivalDate(startDate), locale)
    : formatDateRange(festivalDate(startDate), festivalDate(endDate), locale);
}

/**
 * A festival as calendar rows, one per day, linking to that day of the programme. The calendar
 * is Norwegian, so titles are too: «Board Game Masters – fredag 29. januar».
 */
export function festivalDayRows(festival: FestivalCalendarTypes): CalendarEventTypes[] {
  const name = festivalNameNb(festival.title);
  return (
    (festival.days ?? [])
      // `?dag=N` is a position in the whole `days` array, so the index is taken before filtering.
      .map((day, index) => ({ day, index }))
      .filter(({ day }) => /^\d{4}-\d{2}-\d{2}$/.test(day.date ?? ''))
      .map(({ day, index }) => {
        const known = dayDateTimes(day);
        const hours = known ?? {
          start: osloTime(day.date, '00:00'),
          end: osloTime(day.date, '23:59'),
        };
        const label = day.label?.nb?.trim();
        return {
          _id: `${festival._id}:${day._key}`,
          title: `${name} – ${label || formatDayLong(festivalDate(day.date), 'nb')}`,
          eventStartTime: hours.start,
          eventEndTime: hours.end,
          category: festival.series === 'annet' ? 'annet' : 'turnering',
          // A day held elsewhere names its own venue.
          location: day.venue?.name ?? festival.venue?.name,
          festivalDay: true,
          festival: {
            slug: festival.slug,
            name,
            image: festival.heroImage ?? null,
            series: festival.series,
          },
          // Only the date is known: the calendar shows the day without made-up times.
          allDay: !known || undefined,
          detailPath: `/arrangementer/${festival.slug}?dag=${index + 1}`,
        };
      })
  );
}
