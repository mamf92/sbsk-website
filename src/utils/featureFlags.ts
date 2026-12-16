import { resolveFeatures } from '../config/features';

/**
 * The resolved flags for this build. The values, and what each one hides, live in
 * `src/config/features.ts`: change them there, not here. See docs/FEATURE_FLAGS.md.
 *
 * A flag hides routes, links and UI only. The server (RLS, `admin_session()`, the sign-up
 * trigger) enforces access whatever a flag says.
 */
const features = resolveFeatures(import.meta.env);

/** «Bli medlem» form, header «Logg inn», member sign-up, Min side, privacy and terms pages. */
export const memberPortalEnabled = features.memberPortal;

/**
 * The portal routes without the portal's links: /login, /to-faktor and the two portals answer
 * by URL, but the header shows no login button. Always on when the full portal is.
 */
export const portalRoutesEnabled = memberPortalEnabled || features.boardPortal;

/** The Kontakt oss form; off shows the club's email instead. */
export const contactFormEnabled = features.contactForm;

/** The language toggle and English pages. Off keeps the site Norwegian-only. */
export const i18nEnabled = features.english;

/** The new design (front page, calendar and the redesigned pages). */
export const redesignEnabled = features.newDesign;

/** Member sign-up for club events (calendar and event pages). Needs the member portal. */
export const eventSignupEnabled = memberPortalEnabled && features.eventSignup;

/** Spillbordet game tables. Needs the member portal; its pages exist in the new design only. */
export const gameTablesEnabled = memberPortalEnabled && features.gameTables;

/** Badges on Min side and the member front page. */
export const badgesEnabled = memberPortalEnabled && features.badges;

/**
 * The installable app: service worker, manifest, «Oppdater» prompt and the install cards. Off,
 * the build ships a worker that removes any app installed from its address (src/pwa/retired-sw.js).
 */
export const pwaEnabled = features.app;

/** The member «Lagre siden som app» card on Min side. Needs the app. */
export const installAppEnabled = pwaEnabled && features.installApp;

/** Push notifications for the board («Varsler», admins only). Needs the app. */
export const pushEnabled = pwaEnabled && features.boardPush;

/** Push notifications for members. Off until the board has tested on a phone. Needs the app. */
export const memberPushEnabled = pwaEnabled && features.memberPush;

/** «Tre på rad» against the computer, under the logo in the footer. New design only. */
export const footerGameEnabled = redesignEnabled && features.footerGame;

/** The «Midtbordet» footer layout (game in the middle) instead of the game under the logo. */
export const footerMiddleEnabled = footerGameEnabled && features.footerMiddle;
