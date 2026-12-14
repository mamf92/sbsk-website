import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('../client', () => ({ supabase: { functions: { invoke } } }));

import { EnablePushError, enablePush } from './push';

const subscription = {
  toJSON: () => ({ endpoint: 'https://push.example/1', keys: { p256dh: 'a', auth: 'b' } }),
  unsubscribe: vi.fn().mockResolvedValue(true),
};

const register = vi.fn();

function stubBrowser(
  registration: Promise<unknown>,
  { existing = null as unknown, permission = 'granted' } = {},
) {
  vi.stubGlobal('Notification', {
    permission: 'default',
    requestPermission: vi.fn().mockResolvedValue(permission),
  });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { ready: registration, getRegistration: () => Promise.resolve(existing), register },
  });
}

const registrationWith = (subscribe: () => Promise<unknown>) => ({
  pushManager: { getSubscription: vi.fn().mockResolvedValue(null), subscribe },
});

beforeEach(() => {
  vi.useFakeTimers();
  invoke.mockReset();
  register.mockReset().mockResolvedValue({});
  subscription.unsubscribe.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('enablePush', () => {
  it('turns on when every step answers', async () => {
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))));
    invoke.mockResolvedValue({ error: null });
    await expect(enablePush(1000)).resolves.toBe('on');
  });

  it('gives up when the service worker never becomes ready', async () => {
    stubBrowser(new Promise(() => {}));
    const result = enablePush(1000);
    const assertion = expect(result).rejects.toMatchObject({ step: 'worker' });
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it('gives up when the browser never answers the subscribe call', async () => {
    stubBrowser(Promise.resolve(registrationWith(() => new Promise(() => {}))));
    const result = enablePush(1000);
    const assertion = expect(result).rejects.toMatchObject({ step: 'subscribe' });
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it('gives up when the server call hangs, and removes the browser subscription even if that stalls', async () => {
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))));
    subscription.unsubscribe.mockReturnValueOnce(new Promise(() => {}));
    invoke.mockReturnValue(new Promise(() => {}));
    const result = enablePush(1000);
    const assertion = expect(result).rejects.toBeInstanceOf(EnablePushError);
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it('goes on when the iPhone records the answer but never settles requestPermission', async () => {
    const notification = {
      permission: 'default',
      requestPermission: vi.fn(() => new Promise(() => {})),
    };
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))));
    vi.stubGlobal('Notification', notification);
    invoke.mockResolvedValue({ error: null });
    const result = enablePush(1000, 5000);
    notification.permission = 'granted';
    await vi.advanceTimersByTimeAsync(300);
    await expect(result).resolves.toBe('on');
    expect(invoke).toHaveBeenCalledWith('push-subscribe', expect.anything());
  });

  it('gives up when the permission prompt never answers at all', async () => {
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))));
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: vi.fn(() => new Promise(() => {})),
    });
    const result = enablePush(1000, 5000);
    const assertion = expect(result).rejects.toMatchObject({ step: 'permission' });
    await vi.advanceTimersByTimeAsync(5000);
    await assertion;
  });

  it('does not ask again when permission is already granted', async () => {
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))));
    const requestPermission = vi.fn();
    vi.stubGlobal('Notification', { permission: 'granted', requestPermission });
    invoke.mockResolvedValue({ error: null });
    await expect(enablePush(1000)).resolves.toBe('on');
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('uses an active registration directly instead of waiting on ready', async () => {
    const active = { active: {}, ...registrationWith(() => Promise.resolve(subscription)) };
    stubBrowser(new Promise(() => {}), { existing: active });
    invoke.mockResolvedValue({ error: null });
    await expect(enablePush(1000)).resolves.toBe('on');
  });

  it('registers the worker itself when the page has none', async () => {
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))));
    invoke.mockResolvedValue({ error: null });
    await expect(enablePush(1000)).resolves.toBe('on');
    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' });
  });

  it('returns off when the person dismisses the prompt', async () => {
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))), {
      permission: 'default',
    });
    await expect(enablePush(1000)).resolves.toBe('off');
  });

  it('waits for the answer when an older Safari only supports the callback form', async () => {
    let callback: ((permission: string) => void) | undefined;
    stubBrowser(Promise.resolve(registrationWith(() => Promise.resolve(subscription))));
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: vi.fn((cb: (permission: string) => void) => {
        callback = cb;
        return undefined;
      }),
    });
    invoke.mockResolvedValue({ error: null });
    const result = enablePush(1000, 5000);
    await vi.advanceTimersByTimeAsync(100);
    callback?.('granted');
    await expect(result).resolves.toBe('on');
  });

  it('shows the server text when the error is a plain object', () => {
    expect(new EnablePushError('server', { cause: { message: 'Unauthorized' } }).detail).toBe(
      'Unauthorized',
    );
  });
});
