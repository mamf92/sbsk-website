/**
 * The club's standing game-night facts, in one place because the front page («Tre trekk») and
 * Om oss both state them. One copy cannot drift from the other, as the club address once did
 * (see `contact.ts`). Change them here when the club changes night, time or place.
 */
export const GAME_NIGHT = {
  /** How often, as a phrase: «Annenhver torsdag». */
  rhythm: 'Annenhver torsdag',
  /** Doors open, as the site writes a time in running text. */
  from: 'klokka 17',
  venue: 'Byhaugkafeen',
  /** For a map search; the venue alone finds the wrong place outside Stavanger. */
  mapQuery: 'Byhaugkafeen, Stavanger',
} as const;
