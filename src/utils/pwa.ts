import { useSyncExternalStore } from 'react';

// Everything the page needs to know about the installed-app side of the site: the update
// prompt and the install prompt. The service worker itself is src/sw.ts.

// ---- Update prompt -------------------------------------------------------------------------

type Listener = () => void;

let updateReady = false;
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
 */
export async function registerServiceWorker(): Promise<void> {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator))
    return;
  if (window.location.pathname.includes('/studio')) return;
  const { registerSW } = await import('virtual:pwa-register');
  applyUpdateFn = registerSW({
    // Register at once rather than on the window's `load` event, which a slow image can hold
    // back for a long time. Push needs the worker, and «Slå på varsler» waits for it.
    immediate: true,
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

/** Tells the waiting worker to take over and reloads the page. */
export function applyUpdate(): void {
  void applyUpdateFn?.(true);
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
