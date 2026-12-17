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
precacheAndRoute(self.__WB_MANIFEST);

// A new worker waits until the visitor presses "Oppdater" in the toast (src/utils/pwa.ts).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') void self.skipWaiting();
});
clientsClaim();

// Supabase first, so nothing below can ever match it. Say it out loud so nobody adds caching
// later without seeing this.
registerRoute(({ url }) => url.hostname.endsWith('.supabase.co'), new NetworkOnly());

// Page loads: the network first, then the precached shell. The shell also answers when the host
// replies 404, which is what GitHub Pages does for every client route (public/404.html is the
// first-visit workaround; an installed visitor never needs it).
registerRoute(
  ({ request, url }) => request.mode === 'navigate' && !url.pathname.includes('/studio'),
  async ({ request }) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
      const response = await fetch(request, { signal: controller.signal });
      clearTimeout(timer);
      if (response.ok) return response;
    } catch {
      /* offline or slow: fall through to the shell */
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
