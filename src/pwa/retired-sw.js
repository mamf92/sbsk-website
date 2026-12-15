// The service worker a build ships when the installable app is off (the `app` flag in
// src/config/features.ts), and the one left at the old /redesign/ address after the preview moved
// to /v2/. A browser that installed the app from that address fetches this file on its next
// update check, and it then removes the app: its own caches, its registration (and with it any
// push subscription), and it reloads the open pages so they come from the network.
//
// Only the caches named after this worker's own scope are deleted. Workbox names its precache
// `workbox-precache-v2-<scope>`, and /v2/ shares the origin, so a wider sweep would empty the
// /v2/ app's cache as well.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const scope = self.registration.scope;
      const names = await self.caches.keys();
      await Promise.all(
        names.filter((name) => name.endsWith(scope)).map((name) => self.caches.delete(name)),
      );
      await self.registration.unregister();
      const pages = await self.clients.matchAll({ type: 'window' });
      await Promise.all(pages.map((page) => page.navigate(page.url).catch(() => {})));
    })(),
  );
});
