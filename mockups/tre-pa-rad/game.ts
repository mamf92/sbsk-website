// Tre på rad: the rules and two computer players, shared by the three mockups.
// Cells are numbered 0–8, row by row, like the die's pips (src/utils/dieFace.ts).

export type Mark = 'a' | 'b';
export type Cell = Mark | null;
export type Board = readonly Cell[];

export const EMPTY: Board = Array<Cell>(9).fill(null);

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

export const other = (mark: Mark): Mark => (mark === 'a' ? 'b' : 'a');

const free = (board: Board) => board.flatMap((cell, i) => (cell ? [] : [i]));

/** The cell that completes a line for `mark`, if there is one. */
function finishing(board: Board, mark: Mark): number | undefined {
  return free(board).find((i) => {
    const next = [...board];
    next[i] = mark;
    const result = outcomeOf(next);
    return result?.kind === 'win';
  });
}

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/**
 * A friendly opponent («Terningen»): wins when it can, blocks a line about to close, likes the
 * middle, otherwise plays anywhere. It never looks two moves ahead, so a fork beats it.
 */
export function friendlyMove(board: Board, me: Mark, random = Math.random): number {
  const win = finishing(board, me);
  if (win !== undefined) return win;
  const block = finishing(board, other(me));
  if (block !== undefined) return block;
  if (!board[4] && random() < 0.7) return 4;
  return pick(free(board), random);
}

function score(board: Board, me: Mark, turn: Mark, depth: number): number {
  const result = outcomeOf(board);
  if (result?.kind === 'win') return result.mark === me ? 10 - depth : depth - 10;
  if (result?.kind === 'draw') return 0;
  const scores = free(board).map((i) => {
    const next = [...board];
    next[i] = turn;
    return score(next, me, other(turn), depth + 1);
  });
  return turn === me ? Math.max(...scores) : Math.min(...scores);
}

/**
 * A perfect opponent («Styret»): full minimax over the 9 cells. It never loses; the best a
 * player can do is a draw. Among equally good moves it picks at random, so games differ.
 */
export function perfectMove(board: Board, me: Mark, random = Math.random): number {
  const options = free(board).map((i) => {
    const next = [...board];
    next[i] = me;
    return { i, value: score(next, me, other(me), 1) };
  });
  const best = Math.max(...options.map((o) => o.value));
  return pick(
    options.filter((o) => o.value === best).map((o) => o.i),
    random,
  );
}

/**
 * How often the computer in the footer (round 2) slips and plays a random free square instead
 * of its best move. Perfect play never loses tre på rad, so without slips a game can at best be
 * drawn. 0 = perfect, 1 = random. One place to tune it.
 */
export const MISTAKE_CHANCE = 0.3;

/** `perfectMove`, except that with `MISTAKE_CHANCE` it plays a random free square. */
export function fallibleMove(
  board: Board,
  me: Mark,
  random = Math.random,
  mistakeChance = MISTAKE_CHANCE,
): number {
  if (random() < mistakeChance) return pick(free(board), random);
  return perfectMove(board, me, random);
}
