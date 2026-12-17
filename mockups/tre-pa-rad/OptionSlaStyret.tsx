import { useState } from 'react';
import { Button } from '../../src/components/ui/Buttons';
import { Dialog } from '../../src/components/ui/Dialog';
import { Eyebrow } from '../../src/components/ui/Eyebrow';
import { perfectMove } from './game';
import type { Board, Mark } from './game';
import { useTicTacToe } from './useTicTacToe';
import type { Score } from './useTicTacToe';
import { ScoreLine } from './ScoreLine';

const onBandHover = 'not-disabled:hover:bg-white! not-disabled:hover:text-darkestblue!';

function Cross({ big }: { big: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={big ? 'size-9' : 'size-6'}>
      <path
        d="M5 5 19 19M19 5 5 19"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

function Ring({ big }: { big: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={big ? 'size-9' : 'size-6'}>
      <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="3.5" fill="none" />
    </svg>
  );
}

/**
 * Valg C, «Slå styret»: tre på rad against the club's board («styret»), who never loses. Chunky
 * square tiles in the button language (hard shadow, lift under a real pointer, press on tap),
 * the record as a hairline row. A draw is the best result, and the copy says so.
 */
export function StyretGame({
  initial,
  headingId,
}: {
  initial?: { board: Board; score?: Score; turn?: Mark };
  /** The game's own `h2`. Left out in the dialog: its title names the game, and the board grows. */
  headingId?: string;
}) {
  const roomy = !headingId;
  const game = useTicTacToe({ computer: perfectMove, initial, delay: 550 });
  const { board, outcome, thinking, score, turn } = game;
  const won = outcome?.kind === 'win' ? outcome : null;

  const status = won
    ? won.mark === 'a'
      ? 'Du slo styret!'
      : 'Styret vant. Ny runde?'
    : outcome?.kind === 'draw'
      ? 'Uavgjort! Det er så godt det blir.'
      : thinking
        ? 'Styret tenker …'
        : board.every((c) => !c) && turn === 'a'
          ? 'Styret taper aldri. Klarer du uavgjort?'
          : 'Din tur. Du har X.';

  return (
    <div className={`flex gap-5 ${roomy ? 'flex-col items-start' : 'items-stretch'}`}>
      <div
        role="group"
        aria-label="Tre på rad mot styret"
        className="grid flex-none grid-cols-3 gap-2"
      >
        {board.map((cell, i) => {
          const faded = won && !won.line.includes(i);
          const base = `focus-visible:outline-focus-ring flex ${roomy ? 'size-16' : 'size-11'} items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2`;
          return cell ? (
            <span
              key={i}
              role="img"
              aria-label={`Rute ${i + 1}: ${cell === 'a' ? 'din X' : 'styrets O'}`}
              className={`${base} transition-opacity duration-(--duration-slow) ${
                cell === 'a'
                  ? 'bg-orange text-darkestblue shadow-2'
                  : 'text-darkblue bg-white shadow-[var(--shadow-accent-2)]'
              } ${faded ? 'opacity-30' : ''}`}
            >
              {cell === 'a' ? <Cross big={roomy} /> : <Ring big={roomy} />}
            </span>
          ) : (
            <button
              key={i}
              type="button"
              disabled={!!outcome || thinking}
              onClick={() => game.play(i)}
              aria-label={`Rute ${i + 1}: tom`}
              className={`${base} lift border border-white/45 bg-white/5 not-disabled:hover:bg-white/15 disabled:opacity-40`}
            />
          );
        })}
      </div>

      <div className="flex min-w-0 flex-col items-start justify-between gap-3">
        <div className="flex flex-col items-start gap-2">
          {headingId ? (
            <h2 id={headingId}>
              <Eyebrow>Slå styret</Eyebrow>
            </h2>
          ) : (
            <Eyebrow>Slå styret</Eyebrow>
          )}
          <p aria-live="polite" className="font-heading text-base leading-snug font-bold">
            {status}
          </p>
        </div>
        <div className="flex flex-col items-start gap-3">
          <ScoreLine
            items={[
              { label: 'Seier', value: score.a },
              { label: 'Uavgjort', value: score.draws },
              { label: 'Tap', value: score.b },
            ]}
          />
          <Button variant="outline" size="sm" className={onBandHover} onClick={game.reset}>
            Ny runde
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Wide screens: the game itself, under the logo. */
export function OptionSlaStyret({
  initial,
}: {
  initial?: { board: Board; score?: Score; turn?: Mark };
}) {
  return (
    <section aria-labelledby="tre-pa-rad-c">
      <StyretGame initial={initial} headingId="tre-pa-rad-c" />
    </section>
  );
}

/** A 3 x 3 of small squares, the teaser's picture of the board. */
function MiniBoard() {
  const fill = ['o', '', 'x', '', 'x', '', '', '', 'o'];
  return (
    <span aria-hidden="true" className="grid flex-none grid-cols-3 gap-0.5">
      {fill.map((f, i) => (
        <span
          key={i}
          className={`size-2.5 ${f === 'x' ? 'bg-orange' : f === 'o' ? 'bg-white' : 'border border-white/45'}`}
        />
      ))}
    </span>
  );
}

/** Phones: one row after the lists; the game opens in the site's dialog. */
export function StyretLauncher({ startOpen = false }: { startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <section aria-labelledby="tre-pa-rad-c-mobil" className="flex items-center gap-3">
      <MiniBoard />
      <h2 id="tre-pa-rad-c-mobil" className="font-heading text-base font-bold">
        Tre på rad mot styret
      </h2>
      <Button
        variant="outline"
        size="sm"
        className={`${onBandHover} ml-auto`}
        onClick={() => setOpen(true)}
      >
        Spill
      </Button>
      {open && (
        <Dialog title="Slå styret i tre på rad" onClose={() => setOpen(false)}>
          <div className="pt-2">
            <StyretGame />
          </div>
          <div className="pt-4">
            <Button variant="primary" size="md" onClick={() => setOpen(false)}>
              Lukk
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
