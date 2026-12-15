import { supabase } from '../client';
import { VAPID_PUBLIC_KEY } from '../../utils/vapid';
import { isIos, isStandalone } from '../../utils/pwa';

/** What the «Varsler» section should show on this device. */
export type PushState =
  | 'unsupported'
  /** iPhone or iPad: push only works from the Home Screen app. */
  | 'ios-needs-install'
  | 'denied'
  | 'off'
  | 'on';

export type NotificationKind =
  | 'admin_new_registration'
  | 'admin_new_member'
  | 'admin_contact_message'
  | 'event_reminder'
  | 'club_news';
export type NotificationChoices = Partial<Record<NotificationKind, boolean>>;

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = value
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(value.length / 4) * 4, '=');
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function supported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function currentPushState(): Promise<PushState> {
  if (!supported()) return isIos() && !isStandalone() ? 'ios-needs-install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription || Notification.permission !== 'granted') return 'off';
  // The browser keeps the subscription across sign-ins. Count it as «on» only when the server
  // has it for the account that is signed in now; otherwise the person would get nothing.
  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id')
    .eq('endpoint', subscription.endpoint)
    .maybeSingle();
  return !error && data ? 'on' : 'off';
}

/** Which step of switching push on failed or took too long. Shown to the person in Norwegian. */
export type EnablePushStep = 'permission' | 'worker' | 'subscribe' | 'server';

export class EnablePushError extends Error {
  readonly step: EnablePushStep;
  /** The browser's own wording, e.g. «AbortError: Registration failed». Empty on a timeout. */
  readonly detail: string;
  constructor(step: EnablePushStep, options?: { cause?: unknown }) {
    super(`Could not enable push (${step})`, options);
    this.name = 'EnablePushError';
    this.step = step;
    const cause = options?.cause;
    const message = (cause as { message?: unknown } | null)?.message;
    this.detail =
      cause instanceof Error
        ? `${cause.name}: ${cause.message}`.slice(0, 160)
        : typeof cause === 'string'
          ? cause.slice(0, 160)
          : typeof message === 'string'
            ? message.slice(0, 160)
            : '';
  }
}

export const ENABLE_PUSH_TIMEOUT_MS = 15_000;

/** Never wait forever: some browsers leave these promises pending without any error. */
function withTimeout<T>(work: Promise<T>, step: EnablePushStep, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new EnablePushError(step)), ms);
  });
  return Promise.race([
    work.catch((cause: unknown) => {
      throw cause instanceof EnablePushError ? cause : new EnablePushError(step, { cause });
    }),
    timeout,
  ]).finally(() => clearTimeout(timer));
}

/** The person may take a while to read the prompt, so this step gets longer than the others. */
export const PERMISSION_TIMEOUT_MS = 60_000;
const PERMISSION_POLL_MS = 250;

/**
 * Asks for permission without trusting the promise alone. On some iPhone versions the prompt
 * records the answer but `requestPermission()` never settles, which left the button spinning.
 * So `Notification.permission` is watched as well, and the first of the two to answer wins.
 */
function askPermission(timeoutMs: number): Promise<NotificationPermission> {
  if (Notification.permission !== 'default') return Promise.resolve(Notification.permission);
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (outcome: () => void) => {
      if (settled) return;
      settled = true;
      clearInterval(poll);
      clearTimeout(timer);
      outcome();
    };
    const answer = (permission: NotificationPermission) => finish(() => resolve(permission));
    const poll = setInterval(() => {
      if (Notification.permission !== 'default') answer(Notification.permission);
    }, PERMISSION_POLL_MS);
    const timer = setTimeout(() => {
      // One last look: the answer may have come in since the previous poll.
      const last = Notification.permission;
      if (last !== 'default') answer(last);
      else finish(() => reject(new EnablePushError('permission')));
    }, timeoutMs);
    try {
      // The callback form as well: older Safari only answers through it and returns nothing.
      const pending = Notification.requestPermission(answer) as
        Promise<NotificationPermission> | undefined;
      if (pending && typeof pending.then === 'function') {
        pending.then(answer, (cause: unknown) =>
          finish(() => reject(new EnablePushError('permission', { cause }))),
        );
      }
    } catch (cause) {
      finish(() => reject(new EnablePushError('permission', { cause })));
    }
  });
}

/**
 * The worker registration to subscribe with. `serviceWorker.ready` waits forever when the page
 * has no registration at all, so look first, and register the worker here if nobody has.
 */
function pushRegistration(timeoutMs: number): Promise<ServiceWorkerRegistration> {
  const container = navigator.serviceWorker;
  return withTimeout(
    (async () => {
      const existing = await container.getRegistration();
      if (existing?.active) return existing;
      if (!existing) {
        const base = import.meta.env.BASE_URL;
        await container.register(`${base}sw.js`, { scope: base });
      }
      return container.ready;
    })(),
    'worker',
    timeoutMs,
  );
}

/** Must run inside a click: browsers refuse the permission prompt anywhere else. */
export async function enablePush(
  timeoutMs = ENABLE_PUSH_TIMEOUT_MS,
  permissionTimeoutMs = PERMISSION_TIMEOUT_MS,
): Promise<PushState> {
  // Nothing may be awaited before this: Safari only shows the prompt during the tap itself.
  const permission = await askPermission(permissionTimeoutMs);
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';
  const registration = await pushRegistration(timeoutMs);
  const subscription = await withTimeout(
    (async () =>
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(VAPID_PUBLIC_KEY),
      })))(),
    'subscribe',
    timeoutMs,
  );
  const json = subscription.toJSON();
  try {
    const { error } = await withTimeout(
      supabase.functions.invoke('push-subscribe', {
        body: { endpoint: json.endpoint, keys: json.keys, userAgent: navigator.userAgent },
      }),
      'server',
      timeoutMs,
    );
    if (error) throw new EnablePushError('server', { cause: error });
  } catch (error) {
    // Best-effort and not awaited: a stalled cleanup must never hold back the error.
    void subscription.unsubscribe().catch(() => undefined);
    throw error;
  }
  return 'on';
}

export async function disablePush(): Promise<void> {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  // RLS lets a member remove only their own devices.
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
  await subscription.unsubscribe();
}

export async function sendTestNotification(): Promise<'ok' | 'rate_limited' | 'failed'> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  const { error, response } = await supabase.functions
    .invoke('push-test', { body: {}, signal: controller.signal })
    .finally(() => clearTimeout(timer));
  if (!error) return 'ok';
  return (error as { context?: Response }).context?.status === 429 || response?.status === 429
    ? 'rate_limited'
    : 'failed';
}

export async function getNotificationChoices(userId: string): Promise<NotificationChoices> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('categories')
    .eq('supabase_id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data?.categories ?? {}) as NotificationChoices;
}

export async function saveNotificationChoices(
  userId: string,
  categories: NotificationChoices,
): Promise<void> {
  const { error } = await supabase
    .from('notification_preferences')
    .upsert({ supabase_id: userId, categories, updated_at: new Date().toISOString() });
  if (error) throw error;
}
