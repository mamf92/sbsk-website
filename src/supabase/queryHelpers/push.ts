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

/** Must run inside a click: browsers refuse the permission prompt anywhere else. */
export async function enablePush(): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(VAPID_PUBLIC_KEY),
    }));
  const json = subscription.toJSON();
  const { error } = await supabase.functions.invoke('push-subscribe', {
    body: { endpoint: json.endpoint, keys: json.keys, userAgent: navigator.userAgent },
  });
  if (error) {
    await subscription.unsubscribe();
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
  const { error, response } = await supabase.functions.invoke('push-test', { body: {} });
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
