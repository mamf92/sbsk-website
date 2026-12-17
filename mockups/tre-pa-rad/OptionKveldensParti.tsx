import Meeple from '../../src/assets/icons/symbols/meeple.svg?react';
import { Button } from '../../src/components/ui/Buttons';
import type { Board, Mark } from './game';
import { useTicTacToe } from './useTicTacToe';
import type { Score } from './useTicTacToe';

const NAME: Record<Mark, string> = { a: 'Oransje', b: 'Blå' };
const INK: Record<Mark, string> = { a: 'text-orange', b: 'text-darkblue' };

/** «||||» with every fifth stroke crossing the four before it, like a score pad. */
function Tally({ count }: { count: number }) {
  const groups = Array.from({ length: Math.ceil(count / 5) }, (_, g) => Math.min(5, count - g * 5));
  return (
    <span aria-hidden="true" className="inline-flex min-h-5 items-end gap-2">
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

// Where the winning stroke runs, in the 0–3 board grid (cell centres at 0.5, 1.5, 2.5).
function strokeOf(line: readonly number[]) {
  const at = (i: number) => [(i % 3) + 0.5, Math.floor(i / 3) + 0.5];
  const [x1, y1] = at(line[0]);
  const [x2, y2] = at(line[2]);
  // Run a little past the outer pieces, as a pen stroke would.
  const dx = (x2 - x1) * 0.18;
  const dy = (y2 - y1) * 0.18;
  return { x1: x1 - dx, y1: y1 - dy, x2: x2 + dx, y2: y2 + dy };
}

/**
 * Valg B, «Kveldens parti»: a cream note pinned under the logo, like the notes on Oppslagstavla.
 * Two players on one screen, orange meeple against blue meeple, the score kept as tally marks.
 * No computer: it is a game for two people at the same table, which is the club's whole idea.
 */
export function OptionKveldensParti({
  initial,
}: {
  initial?: { board: Board; score?: Score; turn?: Mark };
}) {
  const game = useTicTacToe({ initial });
  const { board, outcome, turn, score } = game;
  const won = outcome?.kind === 'win' ? outcome : null;
  const stroke = won ? strokeOf(won.line) : null;

  const status = won
    ? `${NAME[won.mark]} vant!`
    : outcome?.kind === 'draw'
      ? 'Uavgjort. Ny runde?'
      : `${NAME[turn]} sin tur`;

  return (
    <section
      aria-labelledby="tre-pa-rad-b"
      className="bg-cream text-darkestblue surface-light tilt-left relative mx-auto w-full max-w-88 border border-black px-4 pt-4 pb-3 shadow-[var(--shadow-accent-2)] lg:mx-0"
    >
      <span
        aria-hidden="true"
        className="bg-orange absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rounded-full border-2 border-black"
      />
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="tre-pa-rad-b"
          className="font-heading text-xs font-bold tracking-[0.16em] uppercase"
        >
          Kveldens parti
        </h2>
        <span className="font-body text-darkestblue/75 text-xs">To spillere, én skjerm</span>
      </div>

      <div className="mt-2 flex items-center gap-4">
        <div role="group" aria-label="Tre på rad-brettet" className="relative size-36 flex-none">
          {/* The board is drawn, not boxed: four pen lines, no outer frame. */}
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
                disabled={!!cell || !!outcome}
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
                  !outcome && (
                    <Meeple
                      aria-hidden="true"
                      className={`size-9 opacity-0 group-hover:opacity-35 ${INK[turn]}`}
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
                <dt className="inline-flex items-center gap-1.5">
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
