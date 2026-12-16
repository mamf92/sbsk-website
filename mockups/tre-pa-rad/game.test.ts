import { describe, expect, it } from 'vitest';
import { EMPTY, fallibleMove, friendlyMove, other, outcomeOf, perfectMove } from './game';
import type { Board, Cell, Mark } from './game';

const b = (s: string): Board => [...s].map((c) => (c === 'a' || c === 'b' ? c : null) as Cell);

describe('outcomeOf', () => {
  it('finds a diagonal win and its line', () => {
    expect(outcomeOf(b('a...a...a'))).toEqual({ kind: 'win', mark: 'a', line: [0, 4, 8] });
  });
  it('calls a full board with no line a draw', () => {
    expect(outcomeOf(b('abaabbbaa'))).toEqual({ kind: 'draw' });
  });
  it('is null while the game is open', () => {
    expect(outcomeOf(EMPTY)).toBeNull();
  });
});

describe('friendlyMove', () => {
  it('takes a win before a block', () => {
    expect(friendlyMove(b('aa.bb....'), 'b')).toBe(5);
  });
  it('blocks a line about to close', () => {
    expect(friendlyMove(b('aa..b....'), 'b')).toBe(2);
  });
});

describe('perfectMove', () => {
  // Every line of play by the other side, against the perfect player: it must never lose.
  function neverLoses(board: Board, turn: Mark, me: Mark): boolean {
    const result = outcomeOf(board);
    if (result) return !(result.kind === 'win' && result.mark !== me);
    if (turn === me) {
      const next = [...board];
      next[perfectMove(board, me)] = me;
      return neverLoses(next, other(turn), me);
    }
    return board.every((cell, i) => {
      if (cell) return true;
      const next = [...board];
      next[i] = turn;
      return neverLoses(next, other(turn), me);
    });
  }

  it('never loses, whoever starts', () => {
    expect(neverLoses(EMPTY, 'a', 'b')).toBe(true);
    expect(neverLoses(EMPTY, 'b', 'b')).toBe(true);
  });
});

describe('fallibleMove', () => {
  it('plays the perfect move when it does not slip', () => {
    // Must block 2 (a threatens 0-1-2); with no slip it always does.
    for (let i = 0; i < 20; i++) expect(fallibleMove(b('aa..b....'), 'b', Math.random, 0)).toBe(2);
  });
  it('plays some free square when it slips', () => {
    const board = b('aa..b....');
    const cell = fallibleMove(board, 'b', Math.random, 1);
    expect(board[cell]).toBeNull();
  });
  it('can be beaten', () => {
    // Over many games against a player who always takes a winning square or blocks,
    // the slipping computer loses at least once.
    let losses = 0;
    for (let g = 0; g < 200 && losses === 0; g++) {
      const board: Cell[] = [...EMPTY];
      let turn: Mark = g % 2 ? 'a' : 'b';
      while (!outcomeOf(board)) {
        const cell = turn === 'b' ? fallibleMove(board, 'b') : friendlyMove(board, 'a');
        board[cell] = turn;
        turn = other(turn);
      }
      const result = outcomeOf(board);
      if (result?.kind === 'win' && result.mark === 'a') losses++;
    }
    expect(losses).toBeGreaterThan(0);
  });
});
