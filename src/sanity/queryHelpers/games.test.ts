import { describe, expect, it, vi } from 'vitest';

vi.mock('../client', () => ({ client: { fetch: vi.fn() } }));

const { pickBannerGames } = await import('./games');

const game = (id: string, showInBanner?: boolean) => ({
  _id: id,
  title: id,
  image: {},
  showInBanner,
});

describe('pickBannerGames', () => {
  const games = 'abcdefghijklmnopqrst'.split('').map((id) => game(id));

  it('takes 16, in an order that is mixed and the same every time', () => {
    const picked = pickBannerGames(games).map((g) => g._id);
    expect(picked).toHaveLength(16);
    expect(pickBannerGames([...games].reverse()).map((g) => g._id)).toEqual(picked);
    expect(picked).not.toEqual([...picked].sort());
  });

  it('puts the games ticked for the banner first', () => {
    const ticked = [...games.slice(0, 18), game('s', true), game('t', true)];
    const picked = pickBannerGames(ticked).map((g) => g._id);
    expect(picked.slice(0, 2).sort()).toEqual(['s', 't']);
  });
});
