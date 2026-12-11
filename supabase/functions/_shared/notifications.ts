// What a notification says and when it may be sent. Pure functions with no Deno or database
// imports, so Vitest covers them (`notifications.test.ts`) and the Edge Functions stay thin.
//
// The rule behind every text here: nothing that names a person or quotes a message. A
// notification shows on a lock screen. The details are behind the sign-in the tap leads to.

export type NotificationKind =
  'admin_new_registration' | 'admin_new_member' | 'admin_contact_message' | 'test';

export type Locale = 'nb' | 'en';

type KindConfig = {
  /** On when the person has not chosen. */
  defaultOn: boolean;
  /** Sent even in quiet hours. */
  urgent: boolean;
  texts: Record<Locale, { title: string; body: string }>;
  /** A title and a time or post title from public content: the only params a text may use. */
  withParams?: Record<Locale, (params: Params) => { title: string; body: string }>;
};

export type Params = Record<string, unknown>;

function text(params: Params, key: string, max = 80): string {
  const value = params[key];
  return typeof value === 'string' ? value.slice(0, max) : '';
}

export const KINDS: Record<NotificationKind, KindConfig> = {
  admin_new_registration: {
    defaultOn: true,
    urgent: false,
    texts: {
      nb: { title: 'Ny påmelding', body: 'Noen har meldt seg på et arrangement.' },
      en: { title: 'New sign-up', body: 'Someone signed up for an event.' },
    },
  },
  admin_new_member: {
    defaultOn: true,
    urgent: false,
    texts: {
      nb: { title: 'Nytt medlem', body: 'Et nytt medlem er registrert.' },
      en: { title: 'New member', body: 'A new member was registered.' },
    },
  },
  admin_contact_message: {
    defaultOn: true,
    urgent: false,
    texts: {
      nb: { title: 'Ny melding', body: 'Du har fått en ny melding via kontaktskjemaet.' },
      en: { title: 'New message', body: 'A new message arrived through the contact form.' },
    },
  },
  event_reminder: {
    defaultOn: true,
    urgent: false,
    texts: {
      nb: { title: 'I morgen', body: 'Du er påmeldt et arrangement i morgen.' },
      en: { title: 'Tomorrow', body: 'You have signed up for an event tomorrow.' },
    },
    withParams: {
      nb: (p) => ({
        title: 'I morgen',
        body: `${text(p, 'title')}${text(p, 'time') ? ` kl. ${text(p, 'time', 5)}` : ''}`,
      }),
      en: (p) => ({
        title: 'Tomorrow',
        body: `${text(p, 'title')}${text(p, 'time') ? ` at ${text(p, 'time', 5)}` : ''}`,
      }),
    },
  },
  club_news: {
    defaultOn: true,
    urgent: false,
    texts: {
      nb: { title: 'Nytt fra klubben', body: 'Det er lagt ut en ny nyhet.' },
      en: { title: 'News from the club', body: 'A new post was published.' },
    },
    withParams: {
      nb: (p) => ({ title: 'Nytt fra klubben', body: text(p, 'title', 120) }),
      en: (p) => ({ title: 'News from the club', body: text(p, 'title', 120) }),
    },
  },
  test: {
    defaultOn: true,
    urgent: true,
    texts: {
      nb: { title: 'Testvarsel', body: 'Varsler virker på denne enheten.' },
      en: { title: 'Test notification', body: 'Notifications work on this device.' },
    },
  },
};

export function isKnownKind(kind: string): kind is NotificationKind {
  return Object.prototype.hasOwnProperty.call(KINDS, kind);
}

export function render(
  kind: NotificationKind,
  locale: string | null | undefined,
  params: Params = {},
) {
  const lang: Locale = locale === 'en' ? 'en' : 'nb';
  const config = KINDS[kind];
  const withParams = config.withParams?.[lang](params);
  // A text with nothing to fill in falls back to its plain wording rather than going out blank.
  return withParams && withParams.body.trim() ? withParams : config.texts[lang];
}

/** A missing key means "the default for that kind"; a test notification is never switched off. */
export function isEnabled(kind: NotificationKind, categories: unknown): boolean {
  if (kind === 'test') return true;
  if (typeof categories === 'object' && categories !== null && !Array.isArray(categories)) {
    const value = (categories as Record<string, unknown>)[kind];
    if (typeof value === 'boolean') return value;
  }
  return KINDS[kind].defaultOn;
}

// ---- Quiet hours ---------------------------------------------------------------------------

const QUIET_START = 22;
const QUIET_END = 8;

function osloParts(at: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Oslo',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(at);
  return { hour: Number(parts.find((p) => p.type === 'hour')?.value ?? '12') };
}

/**
 * When a notification of this kind may go out: now, or the next 08:00 in Oslo when it is
 * 22:00 to 08:00 there. Found by stepping forward in 15-minute steps, which stays correct across
 * the clock change without any time zone arithmetic of our own.
 */
export function sendTime(kind: NotificationKind, now: Date): Date {
  if (KINDS[kind].urgent) return now;
  const quiet = (d: Date) => {
    const { hour } = osloParts(d);
    return hour >= QUIET_START || hour < QUIET_END;
  };
  if (!quiet(now)) return now;
  let t = new Date(Math.ceil(now.getTime() / 900_000) * 900_000);
  for (let i = 0; i < 4 * 12 && quiet(t); i++) t = new Date(t.getTime() + 900_000);
  return t;
}

/** Minutes to wait before attempt number `attempts` is tried again: 2, 4, 8, 16. */
export function backoffMinutes(attempts: number): number {
  return 2 ** Math.min(Math.max(attempts, 1), 4);
}

export const MAX_ATTEMPTS = 5;
export const MAX_FAILURES_BEFORE_REMOVAL = 5;

// ---- Safety --------------------------------------------------------------------------------

const PUSH_HOSTS = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
  'notify.windows.com',
];

/**
 * Only the browser vendors' own push services. A subscription is an address we POST to, so
 * accepting any https URL would turn the sender into a way to make our server call anywhere.
 */
export function isAllowedPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

/** The browser sends keys as base64url; refuse anything else before it is stored. */
export function isBase64Url(value: unknown, maxLength: number): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= maxLength &&
    /^[A-Za-z0-9_-]+={0,2}$/.test(value)
  );
}

const ALLOWED_ORIGINS = [
  // The club's domain from the launch on (docs/LAUNCH_DOMAIN.md); the github.io address before.
  'https://stavangerbrettspillklubb.no',
  'https://mamf92.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
];

/** The origin to echo in CORS headers, or null when the caller is not one of ours. */
export function allowedOrigin(origin: string | null, extra: string[] = []): string | null {
  if (!origin) return null;
  return [...ALLOWED_ORIGINS, ...extra].includes(origin) ? origin : null;
}
