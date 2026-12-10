import { afterEach, describe, expect, it, vi } from 'vitest';
import { installMode, registerServiceWorker } from './pwa';

const registerSW = vi.fn();
vi.mock('virtual:pwa-register', () => ({ registerSW: (o: unknown) => registerSW(o) }));

afterEach(() => {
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
