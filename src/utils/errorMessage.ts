/**
 * Backend errors reach the UI in English (Supabase Auth, Postgres, fetch). Nothing a visitor
 * reads may come straight from `error.message`: this maps the ones we know to Norwegian and
 * falls back to a Norwegian sentence the caller provides for the rest.
 */
export const NOT_ON_LIST =
  'Vi fant ikke e-posten i medlemslisten. Er du medlem? Kontakt styret, eller send en søknad under Bli medlem.';
export const CODE_INVALID = 'Koden er feil eller for gammel. Be om en ny kode.';

export const KNOWN: ReadonlyArray<[RegExp, string]> = [
  [/invalid login credentials/i, 'Feil e-post eller passord.'],
  [/email not confirmed/i, 'E-postadressen er ikke bekreftet ennå. Sjekk innboksen din.'],
  [
    /user already registered|already been registered/i,
    'Det finnes allerede en konto med denne e-postadressen.',
  ],
  [
    /password should be at least|weak password|password is too/i,
    'Passordet er for svakt. Velg et lengre og mer unikt passord.',
  ],
  // The signup hook refused the email: it is not an active row in the member register. Accepted
  // enumeration risk, phase 3 decision 6 — the wording stays neutral.
  [
    /database error saving new user|signup rejected|not on the active member register/i,
    NOT_ON_LIST,
  ],
  [/token has expired or is invalid|otp_expired|invalid otp/i, CODE_INVALID],
  [/user is banned/i, 'Kontoen er deaktivert. Kontakt styret.'],
  [/rate limit|too many requests|after \d+ seconds/i, 'For mange forsøk. Vent litt og prøv igjen.'],
  [/signups? not allowed|signup is disabled/i, 'Registrering er ikke åpen akkurat nå.'],
  [
    /failed to fetch|networkerror|network request failed|load failed/i,
    'Fikk ikke kontakt med serveren. Sjekk nettforbindelsen og prøv igjen.',
  ],
];

/** Norwegian text for an unknown error: the known mapping, else `fallback`. */
export function norwegianErrorMessage(error: unknown, fallback: string): string {
  const text =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : typeof error === 'string'
        ? error
        : '';
  return KNOWN.find(([pattern]) => pattern.test(text))?.[1] ?? fallback;
}

/** English for the same known errors, in the same order as `KNOWN`. */
export const KNOWN_EN: ReadonlyArray<string> = [
  'Wrong email or password.',
  'The email address is not confirmed yet. Check your inbox.',
  'There is already an account with this email address.',
  'The password is too weak. Choose a longer, more unique password.',
  'We could not find the email on the member list. Are you a member? Contact the board, or apply under Bli medlem.',
  'The code is wrong or too old. Ask for a new code.',
  'The account is deactivated. Contact the board.',
  'Too many attempts. Wait a little and try again.',
  'Sign-up is not open right now.',
  'Could not reach the server. Check your connection and try again.',
];

/**
 * `norwegianErrorMessage` for a page shown in the visitor's language: the known mapping in
 * `locale`, else `fallback` (which the caller already wrote in that language).
 */
export function errorMessage(error: unknown, fallback: string, locale: 'nb' | 'en'): string {
  if (locale === 'nb') return norwegianErrorMessage(error, fallback);
  const text =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : typeof error === 'string'
        ? error
        : '';
  const index = KNOWN.findIndex(([pattern]) => pattern.test(text));
  // A `KNOWN` entry without its English twin falls back rather than showing nothing;
  // errorMessage.test.ts checks the two lists stay the same length.
  return (index >= 0 ? KNOWN_EN[index] : undefined) ?? fallback;
}
