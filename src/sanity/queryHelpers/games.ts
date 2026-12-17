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
