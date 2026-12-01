import type { BuyInfo } from '../ui/GameCard';
import { urlFor } from '../../sanity/sanityImageUrl';
import type { GameTypes } from '../../sanity/queryHelpers/games';
import { FALLBACK_GAMES } from './fallbackGames';

/**
 * What the Brettspill page needs from the game list, shared by today's page (`OurGamesSection`)
 * and the new one (`GamesRedesign`): one game shape, the sponsor and the filter scales. The
 * discount dialog is `ui/BuyConfirmDialog`.
 */

/** `GameTypes` and `FallbackGame` normalize to this before render — the only difference
 * between them is where `image` comes from (a Sanity ref vs. a bundled asset URL), and this
 * is the one place that gets resolved. */
export interface DisplayGame {
  _id: string;
  title: string;
  genre?: string;
  description?: string;
  image?: string;
  difficulty: 1 | 2 | 3;
  time: string;
  players: string;
  playersMin: number;
  playersMax: number;
  buyUrl?: string;
  bggUrl?: string;
  videoUrl?: string;
}

// One sponsor site-wide today, so this stays a constant rather than a schema. If a second
// discount partner shows up, promote it to a Sanity singleton next to `gamesHero` — this
// intentionally does not grow a schema for a case that does not exist yet.
export const SPONSOR = {
  name: 'Outland',
  url: 'https://www.outland.no/',
  discountPercent: 15,
  discountCode: 'SBSK15',
};

/** Real content wins the moment the Studio has any games in it — same rule HomeHeroSection
 * applies to its own hardcoded fallback. */
export function toDisplayGames(games: GameTypes[]): DisplayGame[] {
  return games.length > 0
    ? games.map((game) => ({
        ...game,
        image: game.image
          ? urlFor(game.image).width(600).height(600).fit('crop').auto('format').url()
          : undefined,
      }))
    : FALLBACK_GAMES;
}

export const DIFFICULTIES: Array<{ value: 0 | 1 | 2 | 3; label: string }> = [
  { value: 0, label: 'Alle' },
  { value: 1, label: 'Lett' },
  { value: 2, label: 'Middels' },
  { value: 3, label: 'Avansert' },
];

export const PLAYER_BUCKETS: Array<{ key: string; label: string; lo?: number; hi?: number }> = [
  { key: 'alle', label: 'Alle' },
  { key: '1-2', label: '1–2', lo: 1, hi: 2 },
  { key: '3-4', label: '3–4', lo: 3, hi: 4 },
  { key: '5+', label: '5+', lo: 5, hi: 99 },
];

/** Search on title and genre; players match on overlap with the bucket, not containment. */
export function filterGames(
  games: DisplayGame[],
  { query, difficulty, playerBucket }: { query: string; difficulty: number; playerBucket: string },
): DisplayGame[] {
  const q = query.trim().toLowerCase();
  const bucket = PLAYER_BUCKETS.find((b) => b.key === playerBucket);
  return games.filter((game) => {
    if (
      q &&
      !(game.title.toLowerCase().includes(q) || (game.genre ?? '').toLowerCase().includes(q))
    ) {
      return false;
    }
    if (difficulty && game.difficulty !== difficulty) return false;
    if (bucket?.lo != null && bucket.hi != null) {
      if (!(game.playersMax >= bucket.lo && game.playersMin <= bucket.hi)) return false;
    }
    return true;
  });
}

/**
 * Copies the code before the dialog opens, and says whether it worked. `writeText` rejects
 * asynchronously (permission denied, an unfocused in-app webview) and throws on insecure
 * origins; either way the dialog still shows the code, without claiming it was copied.
 */
export async function copyDiscountCode(info: BuyInfo): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false;
    await navigator.clipboard.writeText(info.discountCode);
    return true;
  } catch {
    return false;
  }
}
