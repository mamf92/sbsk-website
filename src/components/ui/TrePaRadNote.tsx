import Meeple from '../../assets/icons/symbols/meeple.svg?react';
import { Button } from './Buttons';
import { fallibleMove } from '../../utils/ticTacToe';
import type { Board, Mark } from '../../utils/ticTacToe';
import { useTicTacToe } from '../../hooks/useTicTacToe';

// You are always orange, the computer blue. The words beside each meeple are the whole legend.
const NAME: Record<Mark, string> = { a: 'Du', b: 'Datamaskin' };
const INK: Record<Mark, string> = { a: 'text-orange', b: 'text-darkblue' };

/** «||||» with every fifth stroke crossing the four before it, like a score pad. */
function Tally({ count }: { count: number }) {
  const groups = Array.from({ length: Math.ceil(count / 5) }, (_, g) => Math.min(5, count - g * 5));
  return (
    <span
      aria-hidden="true"
      className="inline-flex min-h-5 max-w-24 flex-wrap items-end justify-end gap-x-2 gap-y-1"
    >
      {groups.map((n, g) => (
        <span key={g} className="relative inline-flex gap-[3px]">
          {Array.from({ length: Math.min(n, 4) }, (_, i) => (
            <span key={i} className="bg-darkestblue h-5 w-[2px]" />
          ))}
          {n === 5 && (
            <span className="bg-darkestblue absolute top-1/2 -left-1 h-[2px] w-[calc(100%+0.5rem)] -rotate-[24deg]" />
          )}
        </span>
      ))}
    </span>
  );
}

// Where the winning pen stroke runs, in the 0–3 board grid (cell centres at 0.5, 1.5, 2.5).
function strokeOf(line: readonly number[]) {
  const at = (i: number) => [(i % 3) + 0.5, Math.floor(i / 3) + 0.5];
  const [x1, y1] = at(line[0]);
  const [x2, y2] = at(line[2]);
  const dx = (x2 - x1) * 0.18;
  const dy = (y2 - y1) * 0.18;
  return { x1: x1 - dx, y1: y1 - dy, x2: x2 + dx, y2: y2 + dy };
}

/**
 * Tre på rad on a pinned note, the footer's game (docs/plans/redesign-footer.md §9): orange
 * meeple «Du» against blue meeple «Datamaskin», the score as tally marks. The computer plays
 * perfectly except when it slips (`MISTAKE_CHANCE` in src/utils/ticTacToe.ts), so a game can be
 * won. The paper, its shadow and its tilt come from where it sits (`className`), so it never
 * matches the band behind it.
 */
export function TrePaRadNote({
  className,
  pin = 'bg-orange',
  headingId,
  computer = fallibleMove,
}: {
  /** Paper fill, shadow and tilt, e.g. `bg-cream shadow-[var(--shadow-accent-2)] tilt-left`. */
  className: string;
  /** The pin's fill class. */
  pin?: string;
  headingId: string;
  /** The computer's move; tests pass a fixed one. */
  computer?: (board: Board, me: Mark) => number;
}) {
  const game = useTicTacToe({ computer });
  const { board, outcome, turn, score, thinking } = game;
  const won = outcome?.kind === 'win' ? outcome : null;
  const stroke = won ? strokeOf(won.line) : null;

  const status = won
    ? won.mark === 'a'
      ? 'Du vant!'
      : 'Datamaskinen vant.'
    : outcome?.kind === 'draw'
      ? 'Uavgjort.'
      : thinking
        ? 'Datamaskinen tenker …'
        : 'Din tur';

  return (
    <section
      aria-labelledby={headingId}
      className={`text-darkestblue surface-light relative w-full max-w-88 border border-black px-4 pt-4 pb-3 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rounded-full border-2 border-black ${pin}`}
      />
      <h2 id={headingId} className="font-heading text-xs font-bold tracking-[0.16em] uppercase">
        Tre på rad
      </h2>

      <div className="mt-2 flex items-center gap-4">
        <div role="group" aria-label="Brettet" className="relative size-36 flex-none">
          {/* Drawn, not boxed: four pen lines, no outer frame. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 3 3"
            className="text-darkestblue absolute inset-0 size-full"
          >
            <path
              d="M1 0.08 L1.02 2.92 M2 0.06 L1.98 2.94 M0.08 1.02 L2.93 0.99 M0.06 2 L2.94 2.02"
              stroke="currentColor"
              strokeWidth="0.05"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <div className="relative grid size-full grid-cols-3 grid-rows-3">
            {board.map((cell, i) => (
              <button
                key={i}
                type="button"
                disabled={!!cell || !!outcome || thinking}
                onClick={() => game.play(i)}
                aria-label={`Rute ${i + 1}: ${cell ? NAME[cell] : 'tom'}`}
                className="group focus-visible:outline-darkestblue flex items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-4"
              >
                {cell ? (
                  <Meeple
                    aria-hidden="true"
                    className={`size-9 drop-shadow-[2px_2px_0_var(--color-darkestblue)] ${INK[cell]} ${
                      won && !won.line.includes(i) ? 'opacity-35' : ''
                    }`}
                  />
                ) : (
                  !outcome &&
                  !thinking && (
                    <Meeple
                      aria-hidden="true"
                      className={`size-9 opacity-0 group-hover:opacity-35 ${INK.a}`}
                    />
                  )
                )}
              </button>
            ))}
          </div>
          {stroke && (
            <svg
              aria-hidden="true"
              viewBox="0 0 3 3"
              className="pointer-events-none absolute inset-0 size-full"
            >
              <line
                {...stroke}
                stroke="var(--color-darkestblue)"
                strokeWidth="0.09"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
          <p
            aria-live="polite"
            className="font-heading flex items-center gap-1.5 text-base leading-tight font-bold"
          >
            {!outcome && <Meeple aria-hidden="true" className={`size-5 flex-none ${INK[turn]}`} />}
            {status}
          </p>
          <dl className="font-body flex w-full flex-col gap-1.5 text-sm">
            {(['a', 'b'] as const).map((mark) => (
              <div key={mark} className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-1.5 font-bold">
                  <Meeple aria-hidden="true" className={`size-4 ${INK[mark]}`} />
                  {NAME[mark]}
                </dt>
                <dd>
                  <Tally count={score[mark]} />
                  <span className="sr-only">{score[mark]}</span>
                </dd>
              </div>
            ))}
          </dl>
          <Button variant="outline" size="sm" onClick={game.reset}>
            Nytt parti
          </Button>
        </div>
      </div>
    </section>
  );
}

TrePaRadNote.displayName = 'TrePaRadNote';
