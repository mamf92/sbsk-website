/**
 * Names and descriptions for the badges seeded in
 * supabase/migrations/20261122030000_badges.sql, keyed by slug. The database owns the rules;
 * this file owns the words. Shaped `{ nb, en? }` like src/content/legal.ts, for translation.
 */
export interface BadgeText {
  name: { nb: string; en?: string };
  description: { nb: string; en?: string };
  /** What the progress counts, after "3 av 10": "innsjekkinger". Only for automatic badges. */
  unit?: { nb: string; en: string };
  /** Given by the board, not earned by a rule. */
  manual?: boolean;
}

export const BADGES: Record<string, BadgeText> = {
  'first-roll': {
    name: { nb: 'Første kast', en: 'First roll' },
    description: {
      nb: 'Sjekket inn på et arrangement for første gang.',
      en: 'Checked in at an event for the first time.',
    },
    unit: { nb: 'innsjekk', en: 'check-in' },
  },
  regular: {
    name: { nb: 'Stamgjest', en: 'Regular' },
    description: { nb: 'Sjekket inn 10 ganger.', en: 'Checked in 10 times.' },
    unit: { nb: 'innsjekkinger', en: 'check-ins' },
  },
  veteran: {
    name: { nb: 'Veteran', en: 'Veteran' },
    description: { nb: 'Sjekket inn 25 ganger.', en: 'Checked in 25 times.' },
    unit: { nb: 'innsjekkinger', en: 'check-ins' },
  },
  fifty: {
    name: { nb: 'Halvhundre', en: 'Half-century' },
    description: { nb: 'Sjekket inn 50 ganger.', en: 'Checked in 50 times.' },
    unit: { nb: 'innsjekkinger', en: 'check-ins' },
  },
  hundred: {
    name: { nb: 'Hundreklubben', en: 'The Hundred Club' },
    description: { nb: 'Sjekket inn 100 ganger.', en: 'Checked in 100 times.' },
    unit: { nb: 'innsjekkinger', en: 'check-ins' },
  },
  'all-rounder': {
    name: { nb: 'Allsidig', en: 'All-rounder' },
    description: {
      nb: 'Vært på tre ulike typer arrangementer.',
      en: 'Been to three different kinds of events.',
    },
    unit: { nb: 'typer', en: 'kinds' },
  },
  'tournament-player': {
    name: { nb: 'Turneringsspiller', en: 'Tournament player' },
    description: { nb: 'Spilt i en turnering.', en: 'Played in a tournament.' },
    unit: { nb: 'turnering', en: 'tournament' },
  },
  masters: {
    name: { nb: 'Masters-deltaker', en: 'Masters participant' },
    description: { nb: 'Vært på Board Game Masters.', en: 'Been to Board Game Masters.' },
    unit: { nb: 'turnering', en: 'tournament' },
  },
  'streak-4': {
    name: { nb: 'Trofast', en: 'Faithful' },
    description: { nb: 'Sjekket inn fire måneder på rad.', en: 'Checked in four months in a row.' },
    unit: { nb: 'måneder på rad', en: 'months in a row' },
  },
  'three-years': {
    name: { nb: 'Tre år ved bordet', en: 'Three years at the table' },
    description: { nb: 'Medlem i tre år.', en: 'A member for three years.' },
    unit: { nb: 'år', en: 'years' },
  },
  supporter: {
    name: { nb: 'Støttespiller', en: 'Supporter' },
    description: {
      nb: 'Betalt medlemskap for to sesonger.',
      en: 'Paid membership for two seasons.',
    },
    unit: { nb: 'betalte sesonger', en: 'paid seasons' },
  },
  'helping-hand': {
    name: { nb: 'Hjelpende hånd', en: 'Helping hand' },
    description: {
      nb: 'Gitt av styret for frivillig innsats.',
      en: 'Given by the board for volunteering.',
    },
    manual: true,
  },
  board: {
    name: { nb: 'Styreverv', en: 'Board member' },
    description: {
      nb: 'Gitt av styret for å ha sittet i styret.',
      en: 'Given by the board for serving on the board.',
    },
    manual: true,
  },
  teacher: {
    name: { nb: 'Spillforklarer', en: 'Rules teacher' },
    description: {
      nb: 'Gitt av styret for å lære bort spill.',
      en: 'Given by the board for teaching games.',
    },
    manual: true,
  },
};

/** The badges the board gives by hand, in the order the dialog lists them. */
export const MANUAL_BADGE_SLUGS = Object.keys(BADGES).filter((slug) => BADGES[slug].manual);

/**
 * The event categories badge rules may name: Sanity's `event.category` options plus
 * `festival`, which check-in writes for Board Game Masters. The badges migration's pgTAP test
 * holds the same list; badges.test.ts fails if the schema's options drift from it.
 */
export const BADGE_CATEGORIES = ['spillkveld', 'turnering', 'annet', 'festival'] as const;

/** A badge's name for a slug the app has no text for yet (a newer migration than the bundle). */
export function badgeText(slug: string): BadgeText {
  return BADGES[slug] ?? { name: { nb: slug }, description: { nb: '' } };
}
