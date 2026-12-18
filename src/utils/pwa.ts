import { useSyncExternalStore } from 'react';
import { pwaEnabled } from './featureFlags';
import { BUILD_ID } from './buildInfo';

// Everything the page needs to know about the installed-app side of the site: the update
// prompt and the install prompt. The service worker itself is src/sw.ts.

// ---- Update prompt -------------------------------------------------------------------------

type Listener = () => void;

let updateReady = false;
/** The page knows of a new build only through version.json, not from a waiting worker. */
let learnedFromVersionFile = false;
let applyUpdateFn: ((reload?: boolean) => Promise<void>) | undefined;
const updateListeners = new Set<Listener>();

function setUpdateReady(value: boolean) {
  updateReady = value;
  updateListeners.forEach((listener) => listener());
}

/**
 * Registers the service worker. Production only: in `vite dev` a worker would serve stale files,
 * and the Studio (`/studio`) never gets one, because it is several MB that must stay out of the
 * cache and has nothing to gain from it.
 *
 * In a build without the app (the `app` flag) nothing is registered, and a worker left over from
 * an earlier visit is removed. The build's own sw.js is then src/pwa/retired-sw.js, which does
 * the same for a visitor who never opens a page that runs this code.
 */
export async function registerServiceWorker(): Promise<void> {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator))
    return;
  if (!pwaEnabled) {
    await removeOwnServiceWorker();
    return;
  }
  if (window.location.pathname.includes('/studio')) return;
  const { registerSW } = await import('virtual:pwa-register');
  applyUpdateFn = registerSW({
    onNeedRefresh: () => setUpdateReady(true),
    // An installed app is rarely reloaded, so the browser seldom looks for a new worker on its
    // own. Look every time the app comes back to the front.
    onRegisteredSW: (_url, registration) => {
      if (!registration) return;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update().catch(() => {});
      });
    },
  });
}

/**
 * Unregisters the worker whose scope is this build's base, and only that one: /v2/ has its own
 * worker one level down, which `getRegistration()` from the root would not return anyway, but
 * the scope check keeps it that way whatever the browser picks.
 */
async function removeOwnServiceWorker(): Promise<void> {
  try {
    const scope = new URL(import.meta.env.BASE_URL, window.location.origin).href;
    const registration = await navigator.serviceWorker.getRegistration(scope);
    if (registration && registration.scope === scope) await registration.unregister();
  } catch {
    /* nothing to remove, or the browser refused: the retired sw.js does it on its next check */
  }
}

/**
 * Offers a reload when the site has been deployed again since this page loaded. Works with or
 * without a service worker, which the MVP at the root does not have: GitHub Pages lets a browser
 * keep `index.html` for 10 minutes, and a tab that stays open never looks again. Asks for
 * `version.json` (written by vite.config.ts) when the tab comes back to the front and every
 * 30 minutes while it is open. A failed request says nothing, so offline never shows the toast.
 */
export const BUILD_CHECK_MS = 30 * 60 * 1000;

export function watchForNewBuild(): void {
  if (!import.meta.env.PROD || typeof document === 'undefined') return;
  if (BUILD_ID === 'lokal' || BUILD_ID === 'dev') return;
  const check = async () => {
    if (updateReady) return;
    try {
      const url = new URL(
        'version.json',
        new URL(import.meta.env.BASE_URL, window.location.origin),
      );
      url.searchParams.set('t', String(Date.now()));
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) return;
      const data: unknown = await response.json();
      const latest = (data as { build?: unknown } | null)?.build;
      if (typeof latest === 'string' && latest && latest !== BUILD_ID) {
        learnedFromVersionFile = true;
        setUpdateReady(true);
      }
    } catch {
      /* offline, or not JSON: stay quiet */
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void check();
  }, BUILD_CHECK_MS);
  void check();
}

/** How long to wait for the new worker to take over before reloading anyway. */
const UPDATE_FALLBACK_MS = 3000;

/**
 * Tells the waiting worker to take over and reloads the page.
 *
 * The reload is ours, not the plugin's: workbox-window only reloads when the page was already
 * controlled by a worker at the moment it registered. A tab opened without one (first visit, or a
 * hard reload) is claimed later and stays open for days on a desktop, so the plugin's reload never
 * came and the button did nothing. A timeout reloads too, so a missed message is never a dead button.
 */
export function applyUpdate(): void {
  let reloaded = false;
  const reload = () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  };
  // No worker waiting (the MVP has none, or the page learned of the new build from version.json):
  // a plain reload fetches the new index.html.
  if (learnedFromVersionFile && !applyUpdateFn) return reload();
  navigator.serviceWorker?.addEventListener('controllerchange', reload, { once: true });
  window.setTimeout(reload, UPDATE_FALLBACK_MS);
  // `false`: the plugin does not reload; `reload` above does, once.
  void applyUpdateFn?.(false);
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    (listener) => {
      updateListeners.add(listener);
      return () => updateListeners.delete(listener);
    },
    () => updateReady,
    () => false,
  );
}

// ---- Install prompt ------------------------------------------------------------------------

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let installEvent: InstallPromptEvent | null = null;
const installListeners = new Set<Listener>();

function notifyInstall() {
  installListeners.forEach((listener) => listener());
}

/**
 * Chrome, Edge and Android fire `beforeinstallprompt` once, early. It has to be caught at start-up,
 * not when a settings page opens, or it is gone. Safari on iPhone never fires it (see `installMode`).
 */
export function captureInstallPrompt(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installEvent = event as InstallPromptEvent;
    notifyInstall();
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    notifyInstall();
  });
}

export type InstallMode =
  /** Already running as an installed app. */
  | 'installed'
  /** The browser can show its own install dialog. */
  | 'prompt'
  /** iPhone or iPad in Safari: the visitor has to use Share → Add to Home Screen. */
  | 'ios'
  | 'none';

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function installMode(): InstallMode {
  if (isStandalone()) return 'installed';
  if (installEvent) return 'prompt';
  if (isIos()) return 'ios';
  return 'none';
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(
    (listener) => {
      installListeners.add(listener);
      return () => installListeners.delete(listener);
    },
    installMode,
    () => 'none',
  );
}

/** Opens the browser's install dialog. Only meaningful when `installMode()` is `'prompt'`. */
export async function promptInstall(): Promise<void> {
  const event = installEvent;
  if (!event) return;
  await event.prompt();
  await event.userChoice;
  installEvent = null;
  notifyInstall();
}

// ---- Touch devices -------------------------------------------------------------------------

const COARSE_POINTER = '(any-pointer: coarse)';

/**
 * True when the device has a touch screen. Judged by input capability, never by screen width or
 * user agent: iPad Safari reports itself as a Mac, but it still reports touch points.
 */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.(COARSE_POINTER).matches === true ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
}

/** Follows `isTouchDevice()`, so a tablet docked to a keyboard and mouse updates live. */
export function useTouchDevice(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia?.(COARSE_POINTER);
      query?.addEventListener?.('change', listener);
      return () => query?.removeEventListener?.('change', listener);
    },
    isTouchDevice,
    () => false,
  );
}
