/**
 * The club's public address, in one place because it is written into the footer on every page,
 * the Kontakt oss page and the Bli medlem page — three copies that drifted out of sync with
 * reality the last time it changed (#254). The club reads this inbox; `hei@sbsk.no`, which
 * these three used to show, is not an address anyone has.
 *
 * Not to be confused with the `@sbsk.no` domain in `ics.ts`, which is an identifier inside a
 * calendar invite rather than somewhere a person sends mail.
 */
export const CLUB_EMAIL = 'sbsklubb@hotmail.com';
export const CLUB_EMAIL_HREF = `mailto:${CLUB_EMAIL}`;

/** The club's Facebook group, where most members talk between game nights. */
export const CLUB_FACEBOOK_URL = 'https://www.facebook.com/groups/1699569943629396';

/**
 * Spond is where the club sends notices about game nights, changes and events. A visitor joins
 * the group in the app with this code (shown on /bli-medlem).
 */
export const SPOND_GROUP_CODE = 'CAMVT';
/** Spond's own site, with the app store links. */
export const SPOND_URL = 'https://www.spond.com/';
/**
 * The group's own invite link. If it is ever null, /bli-medlem offers Spond's site instead, and
 * the code does the joining.
 */
export const SPOND_GROUP_URL: string | null = `https://spond.com/invite/${SPOND_GROUP_CODE}`;
