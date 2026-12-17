import { useCallback, useEffect, useState } from 'react';
import { EMPTY_BOARD, otherMark, outcomeOf } from '../utils/ticTacToe';
import type { Board, Mark } from '../utils/ticTacToe';

export interface TicTacToeScore {
  a: number;
  b: number;
  draws: number;
}

/**
 * One game of tre på rad against a computer plus the running score. The visitor is mark `a`;
 * `computer` plays `b` after `delay` ms, so its move reads as a turn rather than an echo. The
 * starting mark alternates every game. The score lives in memory only: nothing is stored.
 */
export function useTicTacToe({
  computer,
  delay = 500,
}: {
  computer: (board: Board, me: Mark) => number;
  delay?: number;
}) {
  const [board, setBoard] = useState<Board>(EMPTY_BOARD);
  const [opener, setOpener] = useState<Mark>('a');
  const [turn, setTurn] = useState<Mark>('a');
  const [score, setScore] = useState<TicTacToeScore>({ a: 0, b: 0, draws: 0 });
  const outcome = outcomeOf(board);
  const thinking = !outcome && turn === 'b';

  const place = useCallback(
    (cell: number, mark: Mark) => {
      if (board[cell] || outcomeOf(board)) return;
      const next = [...board];
      next[cell] = mark;
      const result = outcomeOf(next);
      setBoard(next);
      if (result?.kind === 'win') setScore((s) => ({ ...s, [result.mark]: s[result.mark] + 1 }));
      else if (result?.kind === 'draw') setScore((s) => ({ ...s, draws: s.draws + 1 }));
      else setTurn(otherMark(mark));
    },
    [board],
  );

  useEffect(() => {
    if (!thinking) return;
    const timer = window.setTimeout(() => place(computer(board, 'b'), 'b'), delay);
    return () => window.clearTimeout(timer);
  }, [thinking, computer, board, delay, place]);

  const play = (cell: number) => {
    if (thinking || outcome || board[cell]) return;
    place(cell, 'a');
  };

  const reset = () => {
    const next = otherMark(opener);
    setOpener(next);
    setTurn(next);
    setBoard(EMPTY_BOARD);
  };

  return { board, turn, score, outcome, thinking, play, reset };
}
