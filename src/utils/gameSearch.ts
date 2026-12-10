/**
 * Spillbordet's search over the club's Brettspill list. The list is short (tens of games), so
 * it filters in the browser on every keystroke.
 */

export interface GameOption {
  _id: string;
  title: string;
  image?: string;
  players: string;
  time: string;
  playersMin: number;
  playersMax: number;
}

/** Lower case, accents and punctuation gone: «Æ» stays, «é» becomes «e». */
export function foldForSearch(text: string): string {
  return text
    .toLocaleLowerCase('nb')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Games whose title has a word starting with the query («ca» finds Catan and Cascadia, «mars»
 * finds Terraforming Mars). Titles that start with it come first, then alphabetical.
 */
export function filterGames<T extends GameOption>(games: T[], query: string, limit = 6): T[] {
  const q = foldForSearch(query);
  if (!q) return [];
  const scored = games
    .map((game) => {
      const title = foldForSearch(game.title);
      if (title.startsWith(q)) return { game, rank: 0 };
      // From the start of any later word: «mars», «to ride».
      const words = title.split(' ');
      if (words.some((_, i) => i > 0 && words.slice(i).join(' ').startsWith(q))) {
        return { game, rank: 1 };
      }
      return null;
    })
    .filter((hit): hit is { game: T; rank: number } => hit !== null);
  scored.sort((a, b) => a.rank - b.rank || a.game.title.localeCompare(b.game.title, 'nb'));
  return scored.slice(0, limit).map((hit) => hit.game);
}

/**
 * What a table can tell about itself from the game's player count. Nothing is enforced: this is
 * only the chip under the table.
 */
export type TableReadiness =
  | { kind: 'open' }
  | { kind: 'missing'; missing: number }
  | { kind: 'ready' }
  | { kind: 'over'; max: number };

export function tableReadiness(
  seated: number,
  game: Pick<GameOption, 'playersMin' | 'playersMax'> | null,
): TableReadiness {
  if (!game) return { kind: 'open' };
  // A solo-capable game still needs a second person to be a table at a club night.
  const min = Math.max(2, game.playersMin);
  if (seated < min) return { kind: 'missing', missing: min - seated };
  if (seated > game.playersMax) return { kind: 'over', max: game.playersMax };
  return { kind: 'ready' };
}
