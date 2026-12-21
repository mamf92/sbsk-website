/**
 * The prebuilt per-event .ics files (see `buildEventIcsFiles` in `calendarFeed.ts`): where they
 * live in a build, and how a page finds out which events have one. Shared by the build and the
 * browser, so both name a file the same way.
 */

export const EVENT_ICS_DIR = 'ics';

/** The JSON list of event ids that have a file in this build. */
export const EVENT_ICS_INDEX = `${EVENT_ICS_DIR}/index.json`;

/** `ics/<id>.ics`, with anything but letters, digits, `-` and `_` made safe for a file name. */
export function eventIcsFileName(uid: string): string {
  return `${EVENT_ICS_DIR}/${uid.replace(/[^A-Za-z0-9_-]/g, '_')}.ics`;
}

/** An entry's times as the index records them, to tell a stale file from a current one. */
export function eventIcsTimes(event: { start: Date; end: Date }): string {
  return `${event.start.toISOString()}/${event.end.toISOString()}`;
}
