/// <reference lib="webworker" />
// The service worker: makes the site installable and keeps the shell and the calendar working
// without a connection. Built by vite-plugin-pwa (`injectManifest`), which fills in
// `self.__WB_MANIFEST` with the list of files to precache. Plan: docs/plans/phase-5-pwa-notifications.md.
//
// What is cached, and what is never cached:
//  - the app shell (precache), and Sanity content and images (runtime, see below);
//  - Supabase and its Edge Functions are NEVER cached: they carry personal data and sign-in.
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { parsePushPayload, safeSameOriginUrl } from './utils/pushPayload';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision: string | null }>;
};

const NAVIGATION_TIMEOUT_MS = 3000;
const DAY = 24 * 60 * 60;

cleanupOutdatedCaches();
// `directoryIndex: ''` (off): by default Workbox also answers the bare address (`/v2/`) straight from
// the precache, cache first, because index.html is in it. That route is registered before the page
// load route below, so the front page was always the version from the visitor's last update, until
// they pressed «Oppdater». Page loads must reach the network-first route instead.
precacheAndRoute(self.__WB_MANIFEST, { directoryIndex: '' });

// A new worker waits until the visitor presses "Oppdater" in the toast (src/utils/pwa.ts).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') void self.skipWaiting();
});
clientsClaim();

// Supabase first, so nothing below can ever match it. Say it out loud so nobody adds caching
// later without seeing this.
registerRoute(({ url }) => url.hostname.endsWith('.supabase.co'), new NetworkOnly());

// Page loads: the network first, then the precached shell. GitHub Pages answers every client route
// with a 404 (public/404.html is the first-visit workaround), so a non-OK answer is not a reason to
// use the precached shell yet: ask for the current index.html first. The precached copy is only
// for when there is no network at all, and may be old.
async function fetchWithTimeout(url: string): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
  try {
    // `no-cache`: ask the server whether the file changed. GitHub Pages lets a browser keep
    // a page for 10 minutes, which is how a fresh deploy stayed hidden.
    return await fetch(url, { cache: 'no-cache', signal: controller.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

registerRoute(
  // A prebuilt .ics file (src/utils/eventIcsFiles.ts) goes straight to the network: Safari must
  // get the calendar file itself, never the app shell in its place.
  ({ request, url }) =>
    request.mode === 'navigate' &&
    !url.pathname.includes('/studio') &&
    !url.pathname.endsWith('.ics'),
  async ({ request }) => {
    const page = await fetchWithTimeout(request.url);
    if (page?.ok) return page;
    if (page) {
      const shell = await fetchWithTimeout(new URL('index.html', self.registration.scope).href);
      if (shell?.ok) return shell;
    }
    return (
      (await matchPrecache('index.html')) ??
      (await matchPrecache('offline.html')) ??
      Response.error()
    );
  },
);

// Calendar and event pages read from Sanity; yesterday's answer beats an empty page offline.
registerRoute(
  ({ url, request }) =>
    request.method === 'GET' &&
    (url.hostname.endsWith('.api.sanity.io') || url.hostname === 'apicdn.sanity.io'),
  new NetworkFirst({
    cacheName: 'sanity-content',
    networkTimeoutSeconds: 3,
    plugins: [new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: DAY })],
  }),
);

registerRoute(
  ({ url }) => url.hostname === 'cdn.sanity.io',
  new StaleWhileRevalidate({
    cacheName: 'sanity-images',
    plugins: [
      // Page images are fetched without CORS, so the worker sees them as opaque (status 0).
      // Accept those as well as plain 200s, and refuse everything else (errors, redirects).
      {
        cacheWillUpdate: async ({ response }) =>
          response.status === 200 || response.type === 'opaque' ? response : null,
      },
      new ExpirationPlugin({ maxEntries: 150, maxAgeSeconds: 7 * DAY }),
    ],
  }),
);

// ---- Push notifications --------------------------------------------------------------------
// The text is written by the server and never holds a name or a message (see
// supabase/functions/_shared/notifications.ts). Anything that is not the expected shape is
// dropped.
self.addEventListener('push', (event) => {
  let data: unknown = null;
  try {
    data = event.data?.json();
  } catch {
    /* not JSON */
  }
  const payload = parsePushPayload(data);
  if (!payload) return;
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      icon: new URL('pwa-192.png', self.registration.scope).href,
      data: { url: payload.url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = safeSameOriginUrl(event.notification.data?.url, self.registration.scope);
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const here = open.find((client) => client.url.startsWith(self.registration.scope));
      if (here) {
        await here.focus();
        if ('navigate' in here) await (here as WindowClient).navigate(target);
      } else {
        await self.clients.openWindow(target);
      }
    })(),
  );
});
