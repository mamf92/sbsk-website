import { EVENT_ICS_INDEX, eventIcsFileName } from './eventIcsFiles';

// Browser-only half of `eventIcsFiles.ts`: the build reads that file too, and has no
// `import.meta.env`.

let index: Promise<Set<string>> | undefined;

/**
 * The ids with a prebuilt file, fetched once per page load. An empty set when the build has no
 * files (local dev, or Sanity failed during the build): callers then fall back to a file made
 * in the page.
 */
export function loadEventIcsIndex(base = import.meta.env.BASE_URL): Promise<Set<string>> {
  index ??= fetch(`${base}${EVENT_ICS_INDEX}`)
    .then((response) => (response.ok ? response.json() : []))
    .then((ids: unknown) => new Set(Array.isArray(ids) ? ids.map(String) : []))
    .catch(() => new Set<string>());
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
