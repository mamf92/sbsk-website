import { EVENT_ICS_INDEX, eventIcsFileName } from './eventIcsFiles';

// Browser-only half of `eventIcsFiles.ts`: the build reads that file too, and has no
// `import.meta.env`.

/** Each id with a prebuilt file, and the times in that file (`eventIcsTimes`). */
export type EventIcsIndex = Map<string, string>;

let index: Promise<EventIcsIndex> | undefined;

/**
 * The ids with a prebuilt file, fetched once per page load. Empty when the build has no
 * files (local dev, or Sanity failed during the build): callers then fall back to a file made
 * in the page.
 */
export function loadEventIcsIndex(base = import.meta.env.BASE_URL): Promise<EventIcsIndex> {
  index ??= fetch(`${base}${EVENT_ICS_INDEX}`)
    .then((response) => (response.ok ? response.json() : {}))
    .then(
      (ids: unknown) =>
        new Map(
          ids && typeof ids === 'object' && !Array.isArray(ids)
            ? Object.entries(ids).map(([id, times]) => [id, String(times)])
            : [],
        ),
    )
    .catch(() => new Map());
  return index;
}

/** For tests: forget the fetched index. */
export function resetEventIcsIndex(): void {
  index = undefined;
}

/** The absolute address of an event's prebuilt file, on this page's origin and base. */
export function eventIcsUrl(uid: string, base = import.meta.env.BASE_URL): string {
  return new URL(`${base}${eventIcsFileName(uid)}`, window.location.href).href;
}
