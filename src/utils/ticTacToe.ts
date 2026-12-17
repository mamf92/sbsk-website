// Tre på rad: the rules and the footer's computer player (docs/plans/redesign-footer.md §9).
// Cells are numbered 0–8, row by row.

export type Mark = 'a' | 'b';
export type Cell = Mark | null;
export type Board = readonly Cell[];

export const EMPTY_BOARD: Board = Array<Cell>(9).fill(null);

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export type Outcome =
  { kind: 'win'; mark: Mark; line: readonly [number, number, number] } | { kind: 'draw' } | null;

export function outcomeOf(board: Board): Outcome {
  for (const line of LINES) {
    const [x, y, z] = line;
    const mark = board[x];
    if (mark && mark === board[y] && mark === board[z]) return { kind: 'win', mark, line };
  }
  return board.every(Boolean) ? { kind: 'draw' } : null;
}

export const otherMark = (mark: Mark): Mark => (mark === 'a' ? 'b' : 'a');

const freeCells = (board: Board) => board.flatMap((cell, i) => (cell ? [] : [i]));

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

function score(board: Board, me: Mark, turn: Mark, depth: number): number {
  const result = outcomeOf(board);
  if (result?.kind === 'win') return result.mark === me ? 10 - depth : depth - 10;
  if (result?.kind === 'draw') return 0;
  const scores = freeCells(board).map((i) => {
    const next = [...board];
    next[i] = turn;
    return score(next, me, otherMark(turn), depth + 1);
  });
  return turn === me ? Math.max(...scores) : Math.min(...scores);
}

/**
 * The best move for `me`: full minimax over the nine cells, so it never loses. Among equally
 * good moves it picks at random, so games differ.
 */
export function perfectMove(board: Board, me: Mark, random = Math.random): number {
  const options = freeCells(board).map((i) => {
    const next = [...board];
    next[i] = me;
    return { i, value: score(next, me, otherMark(me), 1) };
  });
  const best = Math.max(...options.map((o) => o.value));
  return pick(
    options.filter((o) => o.value === best).map((o) => o.i),
    random,
  );
}

/**
 * How often the footer's computer slips and plays a random free square instead of its best
 * move. Perfect play never loses tre på rad, so without slips a visitor could at best draw.
 * 0 = perfect, 1 = random. Martin asked for a beatable computer (16 Dec 2026).
 */
export const MISTAKE_CHANCE = 0.3;

/** `perfectMove`, except that with `mistakeChance` it plays a random free square. */
export function fallibleMove(
  board: Board,
  me: Mark,
  random = Math.random,
  mistakeChance = MISTAKE_CHANCE,
): number {
  if (random() < mistakeChance) return pick(freeCells(board), random);
  return perfectMove(board, me, random);
}
