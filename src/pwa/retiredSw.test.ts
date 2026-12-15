import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

// src/pwa/retired-sw.js ships as a plain file (it is copied, not bundled), so the test runs the
// real bytes against a stubbed worker scope.
const source = readFileSync(resolve(__dirname, 'retired-sw.js'), 'utf8');

function runWorker(scope: string, cacheNames: string[]) {
  const listeners: Record<string, (event: unknown) => void> = {};
  const deleted: string[] = [];
  const navigate = vi.fn(async () => undefined);
  const self = {
    addEventListener: (type: string, fn: (event: unknown) => void) => (listeners[type] = fn),
    skipWaiting: vi.fn(),
    registration: { scope, unregister: vi.fn(async () => true) },
    caches: {
      keys: async () => cacheNames,
      delete: async (name: string) => (deleted.push(name), true),
    },
    clients: { matchAll: async () => [{ url: `${scope}kalender`, navigate }] },
  };
  runInNewContext(source, { self });
  return { self, listeners, deleted, navigate };
}

describe('retired service worker', () => {
  it('removes only its own caches, unregisters, and reloads its pages', async () => {
    const old = 'https://mamf92.github.io/sbsk-website/redesign/';
    const v2 = 'https://mamf92.github.io/sbsk-website/v2/';
    const { self, listeners, deleted, navigate } = runWorker(old, [
      `workbox-precache-v2-${old}`,
      `workbox-precache-v2-${v2}`,
      'sanity-content',
    ]);

    listeners.install({});
    expect(self.skipWaiting).toHaveBeenCalled();

    let done: Promise<unknown> = Promise.resolve();
    listeners.activate({ waitUntil: (promise: Promise<unknown>) => (done = promise) });
    await done;

    expect(deleted).toEqual([`workbox-precache-v2-${old}`]);
    expect(self.registration.unregister).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(`${old}kalender`);
  });

  it("at the root, leaves the /v2/ app's precache alone", async () => {
    const root = 'https://stavangerbrettspillklubb.no/';
    const { listeners, deleted } = runWorker(root, [
      `workbox-precache-v2-${root}`,
      `workbox-precache-v2-${root}v2/`,
    ]);
    let done: Promise<unknown> = Promise.resolve();
    listeners.activate({ waitUntil: (promise: Promise<unknown>) => (done = promise) });
    await done;
    expect(deleted).toEqual([`workbox-precache-v2-${root}`]);
  });
});
