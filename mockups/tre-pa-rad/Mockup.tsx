import { useEffect, useRef, useState } from 'react';
import { applyTheme } from '../../src/utils/theme';
import type { Theme } from '../../src/utils/theme';
import type { DiceLogoHandle } from '../../src/components/ui/DiceLogo';
import { Segmented } from '../../src/components/ui/Segmented';
import { MockFooter } from './MockFooter';
import { OptionTerningen } from './OptionTerningen';
import { OptionKveldensParti } from './OptionKveldensParti';
import { OptionSlaStyret, StyretLauncher } from './OptionSlaStyret';
import type { Board, Cell } from './game';

// Mockup only: three ways to put a playable tre på rad in the footer's empty brand column.
// Not part of the site build. Run `npx vite` from the repo root and open
// /mockups/tre-pa-rad/ (see RATIONALE.md). `?valg=a|b|c`, `?tema=mork`, and `?bilde` (no
// toolbar, demo boards, for the screenshots).

type Option = 'a' | 'b' | 'c';
const params = new URLSearchParams(location.search);
const shot = params.has('bilde');
const startOption = (
  ['a', 'b', 'c'].includes(params.get('valg') ?? '') ? params.get('valg') : 'a'
) as Option;
const startTheme: Theme = params.get('tema') === 'mork' ? 'dark' : 'light';

const b = (s: string): Board => [...s].map((c) => (c === 'a' || c === 'b' ? c : null) as Cell);

// The boards the screenshots show: a game under way, so the pieces and the score read.
const DEMO = {
  a: { board: b('a.b.a.b..'), score: { a: 2, b: 1, draws: 1 } },
  b: { board: b('ab.ba...b'), score: { a: 3, b: 6, draws: 0 }, turn: 'a' as const },
  c: { board: b('b.a.a...b'), score: { a: 0, b: 2, draws: 3 } },
};

const INFO: Record<Option, { name: string; line: string }> = {
  a: { name: 'A · Terningen', line: 'Logoens terning er brettet. Du mot en vennlig datamaskin.' },
  b: { name: 'B · Kveldens parti', line: 'En lapp fra Oppslagstavla. To spillere på én skjerm.' },
  c: {
    name: 'C · Slå styret',
    line: 'Klosser med skygge. Styret taper aldri. På mobil i et vindu.',
  },
};

export function Mockup() {
  const [option, setOption] = useState<Option>(startOption);
  const [theme, setTheme] = useState<Theme>(startTheme);
  const diceRef = useRef<DiceLogoHandle>(null);
  useEffect(() => applyTheme(theme), [theme]);
  const demo = shot ? DEMO[option] : undefined;

  const game =
    option === 'a' ? (
      <OptionTerningen key="a" diceRef={diceRef} initial={demo} />
    ) : option === 'b' ? (
      <OptionKveldensParti key="b" initial={demo} />
    ) : (
      <>
        <div className="max-lg:hidden">
          <OptionSlaStyret key="c" initial={demo} />
        </div>
        <div className="lg:hidden">
          <StyretLauncher startOpen={params.has('vindu')} />
        </div>
      </>
    );

  return (
    <div className="dark:bg-darkestblue flex min-h-dvh flex-col bg-white">
      {!shot && (
        <div className="max-w-shell font-body mx-auto flex w-full flex-col gap-4 px-4 py-6 sm:px-6 dark:text-white">
          <p className="font-heading text-h3 font-bold">Tre på rad i bunnteksten – skisser</p>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              label="Valg"
              value={option}
              onChange={(v) => setOption(v as Option)}
              options={(['a', 'b', 'c'] as const).map((v) => ({ value: v, label: INFO[v].name }))}
            />
            <Segmented
              label="Tema"
              value={theme}
              onChange={(v) => setTheme(v as Theme)}
              options={[
                { value: 'light', label: 'Lyst' },
                { value: 'dark', label: 'Mørkt' },
              ]}
            />
          </div>
          <p>{INFO[option].line} Spill gjerne et parti i bunnteksten under.</p>
        </div>
      )}
      {/* Screenshots put the footer at the bottom; the toolbar view keeps it close. */}
      {shot && <div className="flex-1" />}
      <MockFooter diceRef={diceRef} game={game} gameClassName="lg:pt-1" />
    </div>
  );
}
