/**
 * Every switchable feature of the site, in one place. This is the file to edit to turn a
 * feature on or off on the live site: change its `live` value, merge, and the deploy (about
 * 5 minutes) ships it. See docs/FEATURE_FLAGS.md for the rollout routine.
 *
 * A flag only hides: routes, links and UI. It never opens or closes anything on the server.
 * Row level security, `admin_session()` and the sign-up trigger stay on whatever a flag says,
 * so a hidden feature is as safe as a visible one. Do not rely on a flag for access control.
 *
 * Values are read at build time. `live` is what https://stavangerbrettspillklubb.no (and,
 * until the move, the github.io address) builds with; `preview` is the /redesign/ preview,
 * where the board can try a feature before it goes live. An environment variable set to
 * 'true' or 'false' overrides both, which is how the unit and Playwright suites keep hidden
 * code covered.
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
  | 'boardPush'
  | 'memberPush';

export type Feature = {
  /** The environment variable that overrides the value below ('true' or 'false'). */
  env: string;
  /** Plain-language name, for the board and the docs. */
  name: string;
  /** What a visitor sees when it is on. */
  description: string;
  /** On the live site. */
  live: boolean;
  /** On the /redesign/ preview. */
  preview: boolean;
};

export const FEATURES: Record<FeatureKey, Feature> = {
  newDesign: {
    env: 'VITE_ENABLE_REDESIGN',
    name: 'Nytt design',
    description:
      'The new look for the front page, calendar, Brettspill, Innlegg, Om oss, Min side and Styreportal. Spillbordet and the «Merker» tab exist only here.',
    live: true,
    preview: true,
  },
  memberPortal: {
    env: 'VITE_ENABLE_MEMBER_PORTAL',
    name: 'Medlemmer: Bli medlem, innlogging og Min side',
    description:
      'The «Bli medlem» application form, the header «Logg inn» button, member sign-up at /lag-medlemsprofil, Min side, and the privacy and terms pages. Sign-up stays invite-only on the server.',
    live: false,
    preview: true,
  },
  boardPortal: {
    env: 'VITE_ENABLE_PORTAL_ROUTES',
    name: 'Styreportal (bare via lenke)',
    description:
      '/login, /to-faktor and /styreportal answer by URL, with no «Logg inn» link anywhere. Always on when the member portal is on.',
    live: true,
    preview: true,
  },
  eventSignup: {
    env: 'VITE_ENABLE_EVENT_SIGNUP',
    name: 'Påmelding til arrangementer',
    description:
      'Signed-in members can sign up for club events in the calendar and on event pages, and see who is coming.',
    live: false,
    preview: true,
  },
  gameTables: {
    env: 'VITE_ENABLE_GAME_TABLES',
    name: 'Spillbordet',
    description:
      'Game tables on event and festival pages, the member event page, and the tables panel at door check-in. New design only.',
    live: false,
    preview: true,
  },
  badges: {
    env: 'VITE_ENABLE_BADGES',
    name: 'Merker',
    description:
      'Badges on Min side (the «Merker» tab, «Neste merke») and on the member front page. Badges are still counted in the background when off.',
    live: false,
    preview: true,
  },
  contactForm: {
    env: 'VITE_ENABLE_CONTACT_FORM',
    name: 'Kontaktskjema',
    description:
      'The form on «Kontakt oss». The board reads messages in Styreportal «Meldinger». Off shows the club email instead.',
    live: true,
    preview: true,
  },
  english: {
    env: 'VITE_ENABLE_I18N',
    name: 'Engelsk',
    description:
      'The NO/EN toggle, on pages that exist in English (event pages, Board Game Masters, Min side).',
    live: true,
    preview: true,
  },
  installApp: {
    env: 'VITE_ENABLE_INSTALL_APP',
    name: '«Lagre siden som app» for medlemmer',
    description:
      'The card on Min side that shows members how to add the site to the home screen. The board card in Styreportal is always shown.',
    live: false,
    preview: true,
  },
  boardPush: {
    env: 'VITE_ENABLE_PUSH',
    name: 'Varsler til styret',
    description: 'Push notifications for the board («Varsler» in Styreportal).',
    live: true,
    preview: true,
  },
  memberPush: {
    env: 'VITE_ENABLE_MEMBER_PUSH',
    name: 'Varsler til medlemmer',
    description:
      'Push notifications for members (event reminders, club news). Needs English texts and a board phone test first.',
    live: false,
    preview: false,
  },
};

export type FeatureSet = 'live' | 'preview';

/**
 * The value of every flag for one build. `VITE_FEATURE_SET=preview` picks the preview column;
 * anything else is the live one. A flag's own variable, when 'true' or 'false', wins.
 */
export function resolveFeatures(
  env: Record<string, string | boolean | undefined>,
): Record<FeatureKey, boolean> {
  const set: FeatureSet = env.VITE_FEATURE_SET === 'preview' ? 'preview' : 'live';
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
