import { useCallback, useEffect, useState } from 'react';
import { EMPTY, other, outcomeOf } from './game';
import type { Board, Mark } from './game';

export interface Score {
  a: number;
  b: number;
  draws: number;
}

/**
 * One game of tre på rad plus the running score. `computer` plays mark `b` after a short pause;
 * leave it out for two players on one screen. The starting mark alternates every game, so the
 * computer opens every other one.
 */
export function useTicTacToe({
  computer,
  delay = 450,
  initial,
}: {
  computer?: (board: Board, me: Mark) => number;
  delay?: number;
  /** A board and score to start from (the screenshots' demo states). */
  initial?: { board: Board; score?: Score; turn?: Mark };
} = {}) {
  const [board, setBoard] = useState<Board>(initial?.board ?? EMPTY);
  const [opener, setOpener] = useState<Mark>('a');
  const [turn, setTurn] = useState<Mark>(initial?.turn ?? 'a');
  const [score, setScore] = useState<Score>(initial?.score ?? { a: 0, b: 0, draws: 0 });
  const outcome = outcomeOf(board);
  const thinking = !!computer && !outcome && turn === 'b';

  const place = useCallback(
    (cell: number, mark: Mark) => {
      if (board[cell] || outcomeOf(board)) return;
      const next = [...board];
      next[cell] = mark;
      const result = outcomeOf(next);
      setBoard(next);
      if (result?.kind === 'win') setScore((s) => ({ ...s, [result.mark]: s[result.mark] + 1 }));
      else if (result?.kind === 'draw') setScore((s) => ({ ...s, draws: s.draws + 1 }));
      else setTurn(other(mark));
    },
    [board],
  );

  // The computer's move, after a beat, so it reads as a turn rather than an echo.
  useEffect(() => {
    if (!thinking || !computer) return;
    const timer = window.setTimeout(() => place(computer(board, 'b'), 'b'), delay);
    return () => window.clearTimeout(timer);
  }, [thinking, computer, board, delay, place]);

  const play = (cell: number) => {
    if (thinking || outcome || board[cell]) return;
    place(cell, turn);
  };

  const reset = () => {
    const next = other(opener);
    setOpener(next);
    setTurn(next);
    setBoard(EMPTY);
  };

  return { board, turn, score, outcome, thinking, play, reset };
}
