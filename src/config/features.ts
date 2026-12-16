/**
 * Every switchable feature of the site, in one place. This is the file to edit to turn a
 * feature on or off on the live site: change its `live` value, merge, and the deploy (about
 * 5 minutes) ships it. See docs/FEATURE_FLAGS.md for the rollout routine.
 *
 * A flag only hides: routes, links and UI. It never opens or closes anything on the server.
 * Row level security, `admin_session()` and the sign-up trigger stay on whatever a flag says,
 * so a hidden feature is as safe as a visible one. Do not rely on a flag for access control.
 *
 * Values are read at build time. Every deploy builds the site twice, from the same code:
 * - `live` is the MVP at the site's root (https://stavangerbrettspillklubb.no, until the move the
 *   github.io address): the first public version.
 * - `v2` is the next version at `<site>/v2/`, where the board signs in and tries the features
 *   that come next. To move a feature into the MVP, set its `live` to true.
 * An environment variable set to 'true' or 'false' overrides both, which is how the unit and
 * Playwright suites keep hidden code covered.
 *
 * Pure data and one pure function, with no `import.meta`, so `vite.config.ts` can read it too.
 */

export type FeatureKey =
  | 'newDesign'
  | 'memberPortal'
  | 'boardPortal'
  | 'eventSignup'
  | 'gameTables'
  | 'badges'
  | 'contactForm'
  | 'english'
  | 'installApp'
  | 'app'
  | 'boardPush'
  | 'memberPush'
  | 'footerGame'
  | 'footerMiddle';

export type Feature = {
  /** The environment variable that overrides the value below ('true' or 'false'). */
  env: string;
  /** Plain-language name, for the board and the docs. */
  name: string;
  /** What a visitor sees when it is on. */
  description: string;
  /** On the live site. */
  live: boolean;
  /** On the next version at /v2/. */
  v2: boolean;
};

export const FEATURES: Record<FeatureKey, Feature> = {
  newDesign: {
    env: 'VITE_ENABLE_REDESIGN',
    name: 'Nytt design',
    description:
      'The new look for the front page, calendar, Brettspill, Innlegg, Om oss, Min side and Styreportal. Spillbordet and the «Merker» tab exist only here.',
    live: true,
    v2: true,
  },
  memberPortal: {
    env: 'VITE_ENABLE_MEMBER_PORTAL',
    name: 'Medlemmer: Bli medlem, innlogging og Min side',
    description:
      'The «Bli medlem» application form, «Tre trekk» on the front page, the header «Logg inn» button, member sign-up at /lag-medlemsprofil, Min side, and the privacy and terms pages. Sign-up stays invite-only on the server.',
    live: false,
    v2: true,
  },
  boardPortal: {
    env: 'VITE_ENABLE_PORTAL_ROUTES',
    name: 'Styreportal (bare via lenke)',
    description:
      '/login, /to-faktor and /styreportal answer by URL, with no «Logg inn» link anywhere. Always on when the member portal is on. Off in the MVP: the board signs in at /v2/.',
    live: false,
    v2: true,
  },
  eventSignup: {
    env: 'VITE_ENABLE_EVENT_SIGNUP',
    name: 'Påmelding til arrangementer',
    description:
      'Signed-in members can sign up for club events in the calendar and on event pages, and see who is coming.',
    live: false,
    v2: true,
  },
  gameTables: {
    env: 'VITE_ENABLE_GAME_TABLES',
    name: 'Spillbordet',
    description:
      'Game tables on event and festival pages, the member event page, and the tables panel at door check-in. New design only.',
    live: false,
    v2: true,
  },
  badges: {
    env: 'VITE_ENABLE_BADGES',
    name: 'Merker',
    description:
      'Badges on Min side (the «Merker» tab, «Neste merke») and on the member front page. Badges are still counted in the background when off.',
    live: false,
    v2: true,
  },
  contactForm: {
    env: 'VITE_ENABLE_CONTACT_FORM',
    name: 'Kontaktskjema',
    description:
      'The form on «Kontakt oss». The board reads messages in Styreportal «Meldinger». Off shows the club email instead.',
    live: true,
    v2: true,
  },
  english: {
    env: 'VITE_ENABLE_I18N',
    name: 'Engelsk',
    description:
      'The NO/EN toggle, on pages that exist in English (event pages, Board Game Masters, Min side).',
    live: true,
    v2: true,
  },
  installApp: {
    env: 'VITE_ENABLE_INSTALL_APP',
    name: '«Lagre siden som app» for medlemmer',
    description:
      'The card on Min side that shows members how to add the site to the home screen. The board card in Styreportal needs only the app.',
    live: false,
    v2: true,
  },
  app: {
    env: 'VITE_ENABLE_PWA',
    name: 'App: installering, frakoblet visning og varsler',
    description:
      'The installable app: the service worker (offline pages, «Oppdater» prompt), the web app manifest, the install cards and push notifications. Off removes any app installed from that address. The board and member push flags need it.',
    live: false,
    v2: true,
  },
  boardPush: {
    env: 'VITE_ENABLE_PUSH',
    name: 'Varsler til styret',
    description:
      'Push notifications for the board («Varsler» in Styreportal). Needs the app and the board portal.',
    live: false,
    v2: true,
  },
  memberPush: {
    env: 'VITE_ENABLE_MEMBER_PUSH',
    name: 'Varsler til medlemmer',
    description:
      'Push notifications for members (event reminders, club news). Needs English texts and a board phone test first.',
    live: false,
    v2: false,
  },
  footerGame: {
    env: 'VITE_ENABLE_FOOTER_GAME',
    name: 'Tre på rad i bunnteksten',
    description:
      'A playable «Tre på rad» against the computer on a note under the logo in the footer. Off keeps the footer without the game. New design only.',
    live: true,
    v2: true,
  },
  footerMiddle: {
    env: 'VITE_ENABLE_FOOTER_MIDDLE',
    name: 'Bunnteksten «Midtbordet»',
    description:
      'The «Midtbordet» footer layout: the game on a note in the middle instead of under the logo. Needs «Tre på rad i bunnteksten». Off keeps the game under the logo.',
    live: false,
    v2: true,
  },
};

export type FeatureSet = 'live' | 'v2';

/**
 * The value of every flag for one build. `VITE_FEATURE_SET=v2` picks the v2 column;
 * anything else is the live one. A flag's own variable, when 'true' or 'false', wins.
 */
export function resolveFeatures(
  env: Record<string, string | boolean | undefined>,
): Record<FeatureKey, boolean> {
  const set: FeatureSet = env.VITE_FEATURE_SET === 'v2' ? 'v2' : 'live';
  const resolved = {} as Record<FeatureKey, boolean>;
  for (const [key, feature] of Object.entries(FEATURES) as [FeatureKey, Feature][]) {
    const override = env[feature.env];
    resolved[key] =
      override === 'true' || override === true
        ? true
        : override === 'false' || override === false
          ? false
          : feature[set];
  }
  return resolved;
}
