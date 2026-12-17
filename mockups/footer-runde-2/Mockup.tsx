import { useEffect, useState } from 'react';
import { applyTheme } from '../../src/utils/theme';
import type { Theme } from '../../src/utils/theme';
import { Segmented } from '../../src/components/ui/Segmented';
import { FooterMidtbordet, FooterOppslagstavla, FooterOransje } from './Footers';
import type { Board, Cell } from '../tre-pa-rad/game';

// Mockup only: three footer layouts, each in its own colour, with tre på rad built in. Not part
// of the site build. `npx vite` in the repo root, then /mockups/footer-runde-2/.
// `?valg=1|2|3`, `?tema=mork`, `?bilde` (no toolbar, a game under way, for the screenshots).

type Option = '1' | '2' | '3';
const params = new URLSearchParams(location.search);
const shot = params.has('bilde');
const startOption = (
  ['1', '2', '3'].includes(params.get('valg') ?? '') ? params.get('valg') : '1'
) as Option;
const startTheme: Theme = params.get('tema') === 'mork' ? 'dark' : 'light';

const b = (s: string): Board => [...s].map((c) => (c === 'a' || c === 'b' ? c : null) as Cell);
const DEMO = { board: b('ab..b.a..'), score: { a: 2, b: 3, draws: 1 } };

const INFO: Record<Option, { name: string; line: string }> = {
  '1': {
    name: '1 · Oppslagstavla',
    line: 'Navy som i dag. Lenkene og spillet er lapper festet på tavla.',
  },
  '2': {
    name: '2 · Oransje bord',
    line: 'Hele bunnteksten i oransje. Spillet er bordet til venstre.',
  },
  '3': {
    name: '3 · Midtbordet',
    line: 'Krem i lyst tema, navy i mørkt. Spillet står midt i rommet.',
  },
};

export function Mockup() {
  const [option, setOption] = useState<Option>(startOption);
  const [theme, setTheme] = useState<Theme>(startTheme);
  useEffect(() => applyTheme(theme), [theme]);
  const initial = shot ? DEMO : undefined;

  return (
    <div className="dark:bg-darkestblue flex min-h-dvh flex-col bg-white">
      {!shot && (
        <div className="max-w-shell font-body mx-auto flex w-full flex-col gap-4 px-4 py-6 sm:px-6 dark:text-white">
          <p className="font-heading text-h3 font-bold">Ny bunntekst med tre på rad – skisser</p>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              label="Valg"
              value={option}
              onChange={(v) => setOption(v as Option)}
              options={(['1', '2', '3'] as const).map((v) => ({ value: v, label: INFO[v].name }))}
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
          <p>{INFO[option].line} Spill gjerne et parti mot datamaskinen.</p>
        </div>
      )}
      {shot && <div className="flex-1" />}
      {option === '1' ? (
        <FooterOppslagstavla key="1" initial={initial} />
      ) : option === '2' ? (
        <FooterOransje key="2" initial={initial} />
      ) : (
        <FooterMidtbordet key="3" initial={initial} />
      )}
    </div>
  );
}
