import { describe, expect, it } from 'vitest';
import { EMPTY_BOARD, fallibleMove, otherMark, outcomeOf, perfectMove } from './ticTacToe';
import type { Board, Cell, Mark } from './ticTacToe';

const b = (s: string): Board => [...s].map((c) => (c === 'a' || c === 'b' ? c : null) as Cell);

describe('outcomeOf', () => {
  it('finds a diagonal win and its line', () => {
    expect(outcomeOf(b('a...a...a'))).toEqual({ kind: 'win', mark: 'a', line: [0, 4, 8] });
  });
  it('calls a full board with no line a draw', () => {
    expect(outcomeOf(b('abaabbbaa'))).toEqual({ kind: 'draw' });
  });
  it('is null while the game is open', () => {
    expect(outcomeOf(EMPTY_BOARD)).toBeNull();
  });
});

describe('perfectMove', () => {
  // Every line of play by the other side: the perfect player must never lose.
  function neverLoses(board: Board, turn: Mark, me: Mark): boolean {
    const result = outcomeOf(board);
    if (result) return !(result.kind === 'win' && result.mark !== me);
    if (turn === me) {
      const next = [...board];
      next[perfectMove(board, me)] = me;
      return neverLoses(next, otherMark(turn), me);
    }
    return board.every((cell, i) => {
      if (cell) return true;
      const next = [...board];
      next[i] = turn;
      return neverLoses(next, otherMark(turn), me);
    });
  }

  it('never loses, whoever starts', () => {
    expect(neverLoses(EMPTY_BOARD, 'a', 'b')).toBe(true);
    expect(neverLoses(EMPTY_BOARD, 'b', 'b')).toBe(true);
  });

  it('takes a win before a block', () => {
    expect(perfectMove(b('aa.bb....'), 'b')).toBe(5);
  });
});

describe('fallibleMove', () => {
  it('plays the perfect move when it does not slip', () => {
    for (let i = 0; i < 20; i++) expect(fallibleMove(b('aa..b....'), 'b', Math.random, 0)).toBe(2);
  });

  it('plays a free square when it slips', () => {
    const board = b('aa..b....');
    expect(board[fallibleMove(board, 'b', Math.random, 1)]).toBeNull();
  });

  it('can be beaten by a player who takes wins and blocks', () => {
    const greedy = (board: Board) => {
      for (const mark of ['a', 'b'] as const) {
        const cell = board.findIndex((c, i) => {
          if (c) return false;
          const next = [...board];
          next[i] = mark;
          return outcomeOf(next)?.kind === 'win';
        });
        if (cell >= 0) return cell;
      }
      return board[4] ? board.findIndex((c) => !c) : 4;
    };
    let wins = 0;
    for (let g = 0; g < 300 && wins === 0; g++) {
      const board: Cell[] = [...EMPTY_BOARD];
      let turn: Mark = g % 2 ? 'a' : 'b';
      while (!outcomeOf(board)) {
        board[turn === 'b' ? fallibleMove(board, 'b') : greedy(board)] = turn;
        turn = otherMark(turn);
      }
      const result = outcomeOf(board);
      if (result?.kind === 'win' && result.mark === 'a') wins++;
    }
    expect(wins).toBeGreaterThan(0);
  });
});
