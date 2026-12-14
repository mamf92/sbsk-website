import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('../client', () => ({ supabase: { functions: { invoke } } }));

import { EnablePushError, enablePush } from './push';

const subscription = {
  toJSON: () => ({ endpoint: 'https://push.example/1', keys: { p256dh: 'a', auth: 'b' } }),
  unsubscribe: vi.fn().mockResolvedValue(true),
};

function stubBrowser(registration: Promise<unknown>) {
  vi.stubGlobal('Notification', { requestPermission: vi.fn().mockResolvedValue('granted') });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { ready: registration },
  });
}

const registrationWith = (subscribe: () => Promise<unknown>) => ({
  pushManager: { getSubscription: vi.fn().mockResolvedValue(null), subscribe },
});

beforeEach(() => {
  vi.useFakeTimers();
  invoke.mockReset();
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
});
