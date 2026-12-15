import { useEffect, useRef } from 'react';
import { Button } from '../../src/components/ui/Buttons';
import type { DiceLogoHandle } from '../../src/components/ui/DiceLogo';
import { friendlyMove } from './game';
import type { Board, Mark } from './game';
import { useTicTacToe } from './useTicTacToe';
import type { Score } from './useTicTacToe';
import { ScoreLine } from './ScoreLine';

const onBandHover = 'not-disabled:hover:bg-white! not-disabled:hover:text-darkestblue!';
const POSITIONS = [
  'øverst til venstre',
  'øverst i midten',
  'øverst til høyre',
  'til venstre i midten',
  'i midten',
  'til høyre i midten',
  'nederst til venstre',
  'nederst i midten',
  'nederst til høyre',
];

/** The two diagonals are the die's own «3» face. */
const isDiagonal = (line: readonly number[]) =>
  (line[0] === 0 && line[2] === 8) || (line[0] === 2 && line[2] === 6);

/**
 * Valg A, «Terningen»: the logo's own die, grown into the board. The die's nine pip places are the
 * nine squares; you lay white pips (the logo's), the die answers in navy. A friendly computer
 * that blocks and takes the middle, but can be beaten with a fork. A diagonal win is the die's
 * «3» face, and the logo die rolls to cheer.
 */
export function OptionTerningen({
  diceRef,
  initial,
}: {
  diceRef: React.RefObject<DiceLogoHandle | null>;
  initial?: { board: Board; score?: Score; turn?: Mark };
}) {
  const game = useTicTacToe({ computer: friendlyMove, initial });
  const { board, outcome, thinking, score, turn } = game;
  const won = outcome?.kind === 'win' ? outcome : null;
  const cheered = useRef(false);

  useEffect(() => {
    if (won?.mark === 'a' && !cheered.current) diceRef.current?.roll();
    cheered.current = !!won;
  }, [won, diceRef]);

  const status = won
    ? won.mark === 'a'
      ? isDiagonal(won.line)
        ? 'Du vant – med en treer!'
        : 'Du vant! Tre hvite på rad.'
      : isDiagonal(won.line)
        ? 'Terningen slo en treer.'
        : 'Terningen vant denne gangen.'
    : outcome?.kind === 'draw'
      ? 'Uavgjort. Terningen er full.'
      : thinking
        ? 'Terningen tenker …'
        : board.every((c) => !c) && turn === 'a'
          ? 'Du mot terningen. Legg en hvit prikk.'
          : 'Din tur. Du er hvit.';

  return (
    <section aria-labelledby="tre-pa-rad-a" className="flex items-center gap-4 sm:gap-5">
      <div
        role="group"
        aria-label="Tre på rad på terningen"
        className="bg-orange grid size-38 flex-none grid-cols-3 grid-rows-3 rounded-[26px] p-2 shadow-[4px_4px_0_var(--color-darkorange)] sm:size-40"
      >
        {board.map((cell, i) => {
          const inLine = won?.line.includes(i);
          const faded = won && !inLine;
          return (
            <button
              key={i}
              type="button"
              disabled={!!cell || !!outcome || thinking}
              onClick={() => game.play(i)}
              aria-label={`${POSITIONS[i]}: ${cell === 'a' ? 'din prikk' : cell === 'b' ? 'terningens prikk' : 'tom'}`}
              className="group focus-visible:outline-darkestblue flex items-center justify-center rounded-full focus-visible:outline-3 focus-visible:-outline-offset-2"
            >
              {cell ? (
                <span
                  aria-hidden="true"
                  className={`rounded-full transition-all duration-(--duration-slow) ${faded ? 'size-4' : 'size-7.5 sm:size-8'} ${
                    cell === 'a' ? 'bg-white' : 'bg-darkestblue'
                  } ${inLine ? 'ring-darkestblue ring-offset-orange ring-3 ring-offset-2' : ''}`}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className={`border-darkestblue/45 size-4 rounded-full border-2 border-dashed transition-all duration-(--duration-fast) ${
                    outcome || thinking
                      ? 'opacity-30'
                      : 'group-hover:size-7.5 group-hover:border-solid group-hover:border-white group-hover:bg-white/60'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-col items-start justify-between gap-3 self-stretch py-0.5">
        <div className="flex flex-col gap-1.5">
          <h2
            id="tre-pa-rad-a"
            className="font-heading text-xs font-bold tracking-[0.16em] text-white/70 uppercase"
          >
            Tre på rad
          </h2>
          <p aria-live="polite" className="font-heading text-lg leading-snug font-bold">
            {status}
          </p>
        </div>
        <div className="flex flex-col items-start gap-3">
          <ScoreLine
            items={[
              { label: 'Du', value: score.a },
              { label: 'Terningen', value: score.b },
            ]}
          />
          <Button variant="outline" size="sm" className={onBandHover} onClick={game.reset}>
            Nytt kast
          </Button>
        </div>
      </div>
    </section>
  );
}
