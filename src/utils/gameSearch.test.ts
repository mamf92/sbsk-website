import { describe, expect, it } from 'vitest';
import { filterGames, foldForSearch, tableReadiness, type GameOption } from './gameSearch';

const game = (title: string, playersMin = 2, playersMax = 4): GameOption => ({
  _id: `game-${title}`,
  title,
  players: `${playersMin}–${playersMax}`,
  time: '30',
  playersMin,
  playersMax,
});

const games = [
  game('Terraforming Mars', 1, 5),
  game('Catan', 3, 4),
  game('Cascadia', 1, 4),
  game('Calico', 1, 4),
  game('Ticket to Ride'),
  game('Café International'),
];

describe('filterGames', () => {
  it('finds titles that start with the query first, then alphabetical', () => {
    expect(filterGames(games, 'ca').map((g) => g.title)).toEqual([
      'Café International',
      'Calico',
      'Cascadia',
      'Catan',
    ]);
  });

  it('matches the start of a later word, ignoring case and accents', () => {
    expect(filterGames(games, 'MARS').map((g) => g.title)).toEqual(['Terraforming Mars']);
    expect(filterGames(games, 'cafe').map((g) => g.title)).toEqual(['Café International']);
    expect(filterGames(games, 'to ride').map((g) => g.title)).toEqual(['Ticket to Ride']);
  });

  it('does not match the middle of a word, and returns nothing for an empty query', () => {
    expect(filterGames(games, 'tan')).toEqual([]);
    expect(filterGames(games, '  ')).toEqual([]);
  });

  it('caps the list', () => {
    expect(filterGames(games, 'c', 2)).toHaveLength(2);
  });

  it('folds punctuation to spaces', () => {
    expect(foldForSearch('Ark Nova: Marine Worlds')).toBe('ark nova marine worlds');
  });
});

describe('tableReadiness', () => {
  it('needs at least two at a club table, even for a solo game', () => {
    expect(tableReadiness(1, game('Cascadia', 1, 4))).toEqual({ kind: 'missing', missing: 1 });
  });

  it('is ready inside the player count, and says when there are too many', () => {
    expect(tableReadiness(3, game('Catan', 3, 4))).toEqual({ kind: 'ready' });
    expect(tableReadiness(6, game('Wingspan', 1, 5))).toEqual({ kind: 'over', max: 5 });
  });

  it('has nothing to say about «Åpen for alt»', () => {
    expect(tableReadiness(4, null)).toEqual({ kind: 'open' });
  });
});
