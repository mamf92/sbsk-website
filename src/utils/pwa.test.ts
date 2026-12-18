import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyUpdate, installMode, isTouchDevice, registerServiceWorker } from './pwa';

const registerSW = vi.fn();
vi.mock('virtual:pwa-register', () => ({ registerSW: (o: unknown) => registerSW(o) }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  registerSW.mockClear();
});

describe('registerServiceWorker', () => {
  it('does nothing outside a production build (tests, vite dev)', async () => {
    await registerServiceWorker();
    expect(registerSW).not.toHaveBeenCalled();
  });
});

describe('installMode', () => {
  it('is installed when the page runs as a home-screen app', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(installMode()).toBe('installed');
  });

  it('shows the Safari steps on an iPhone that has not installed it', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: 'iPhone',
      maxTouchPoints: 5,
    });
    expect(installMode()).toBe('ios');
  });

  it('offers nothing on a desktop browser without an install prompt', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    expect(installMode()).toBe('none');
  });
});

describe('isTouchDevice', () => {
  it('is true for a coarse pointer', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('navigator', { maxTouchPoints: 0 });
    expect(isTouchDevice()).toBe(true);
  });

  it('is true for an iPad that reports as a Mac but has touch points', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('navigator', { platform: 'MacIntel', maxTouchPoints: 5 });
    expect(isTouchDevice()).toBe(true);
  });

  it('is false on a computer with only a mouse', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('navigator', { maxTouchPoints: 0 });
    expect(isTouchDevice()).toBe(false);
  });
});

describe('applyUpdate', () => {
  function setup() {
    vi.useFakeTimers();
    const reload = vi.fn();
    let controllerChange: (() => void) | undefined;
    vi.stubGlobal('location', { reload });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        addEventListener: (_type: string, listener: () => void) => {
          controllerChange = listener;
        },
      },
    });
    return { reload, fire: () => controllerChange?.() };
  }

  // Regression: a tab opened without a controlling worker never got the plugin's reload, so the
  // «Oppdater» button did nothing on desktop.
  it('reloads once when the new worker takes control', () => {
    const { reload, fire } = setup();
    applyUpdate();
    expect(reload).not.toHaveBeenCalled();
    fire();
    vi.advanceTimersByTime(5000);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads anyway when no worker takes control in time', () => {
    const { reload } = setup();
    applyUpdate();
    vi.advanceTimersByTime(3000);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('watchForNewBuild', () => {
  it('does nothing outside a production build', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { watchForNewBuild } = await import('./pwa');
    watchForNewBuild();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
