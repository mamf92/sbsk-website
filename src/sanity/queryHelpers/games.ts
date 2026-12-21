import { client } from '../client';
import { type SanityImageSource } from '@sanity/image-url';
import { urlFor } from '../sanityImageUrl';
import type { GameOption } from '../../utils/gameSearch';

export interface GameTypes {
  _id: string;
  title: string;
  genre?: string;
  description?: string;
  image?: SanityImageSource;
  difficulty: 1 | 2 | 3;
  time: string;
  players: string;
  playersMin: number;
  playersMax: number;
  buyUrl?: string;
  bggUrl?: string;
  videoUrl?: string;
}

const GAMES_QUERY = `*[
  _type == "game"
] | order(title asc){
  _id,
  title,
  genre,
  description,
  image,
  difficulty,
  time,
  players,
  playersMin,
  playersMax,
  buyUrl,
  bggUrl,
  videoUrl
}`;

export async function gamesLoader() {
  return { games: await client.fetch<GameTypes[]>(GAMES_QUERY) };
}

const GAME_OPTIONS_QUERY = `*[_type == "game"] | order(title asc){
  _id, title, image, players, time, playersMin, playersMax
}`;

/**
 * The club's games for Spillbordet's search: what a row and a table need, with the box picture
 * as a small square URL. An empty list until the games are in the Studio.
 */
export async function getGameOptions(): Promise<GameOption[]> {
  const games =
    await client.fetch<Array<Omit<GameOption, 'image'> & { image?: SanityImageSource }>>(
      GAME_OPTIONS_QUERY,
    );
  return (games ?? []).map((game) => ({
    ...game,
    image: game.image
      ? urlFor(game.image).width(240).height(240).fit('crop').auto('format').url()
      : undefined,
  }));
}

/** One box on the front page's banner (`GameShelfBanner`): only what a tile needs. */
export interface BannerGame {
  _id: string;
  title: string;
  image: SanityImageSource;
  showInBanner?: boolean;
}

const BANNER_GAMES_QUERY = `*[_type == "game" && defined(image.asset)]{
  _id, title, image, showInBanner
}`;

/** How many boxes the banner holds. A wide screen shows about 9; the rest wrap out of sight. */
export const BANNER_GAME_COUNT = 16;

/** A stable number for a string, so the banner's order is mixed but the same on every visit. */
function stableHash(text: string) {
  // FNV-1a, then a final mix so ids that differ by one letter land far apart.
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/**
 * The banner's boxes: the games ticked «Vis i forsidebanneret» first, then the others with a
 * picture. Each group in a fixed mixed order rather than A–Z, so the strip does not open on
 * the same letter every time.
 */
export function pickBannerGames(games: BannerGame[], count = BANNER_GAME_COUNT): BannerGame[] {
  const mixed = [...games].sort((a, b) => stableHash(a._id) - stableHash(b._id));
  return [
    ...mixed.filter((game) => game.showInBanner),
    ...mixed.filter((game) => !game.showInBanner),
  ].slice(0, count);
}

export async function bannerGamesLoader(): Promise<BannerGame[]> {
  return pickBannerGames((await client.fetch<BannerGame[]>(BANNER_GAMES_QUERY)) ?? []);
}
