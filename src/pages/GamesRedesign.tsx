import { useId, useState, type ReactNode } from 'react';
import { useLoaderData, useNavigationType, useSearchParams } from 'react-router-dom';
import type { GameTypes } from '../sanity/queryHelpers/games';
import type { GamesHeroTypes } from '../sanity/queryHelpers/games-hero';
import { PageTitleBand } from '../components/ui/PageTitleBand';
import { PaperNote } from '../components/ui/PaperNote';
import { GameCard, type BuyInfo } from '../components/ui/GameCard';
import { Button } from '../components/ui/Buttons';
import { Chip } from '../components/ui/Chip';
import EmptyState from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { TextLink } from '../components/ui/TextLink';
import {
  DIFFICULTIES,
  PLAYER_BUCKETS,
  SPONSOR,
  copyDiscountCode,
  filterGames,
  toDisplayGames,
} from '../components/sections/gameCollection';
import { BuyConfirmDialog } from '../components/ui/BuyConfirmDialog';
import { useAuth } from '../hooks/authContext/authContext';
import { memberPortalEnabled } from '../utils/featureFlags';
import { safeExternalUrl } from '../utils/safeUrl';
import gamesHeroArt from '../assets/images/games-hero.webp';
import Tag from '../assets/icons/symbols/tag.svg?react';

/** URL values for «Nivå», in the order of `DIFFICULTIES` (0 is «Alle», which is no parameter). */
const LEVEL_PARAM = ['', 'lett', 'middels', 'avansert'] as const;

const count = (n: number) => `${n} spill`;

/**
 * «Brettspill» (`/våre-spill`) in the new design, behind `redesignEnabled`; see
 * docs/plans/redesign-brettspill.md. The calendar's title band with the house-style art, the
 * members' discount said once, one toolbar, and the game cards in their `list` layout. Search
 * and filters live in the URL (`?q=`, `?nivå=lett`, `?spillere=5+`), as on /innlegg.
 */
export default function GamesRedesign() {
  const { gamesHero, games } = useLoaderData() as {
    gamesHero: GamesHeroTypes | null;
    games: GameTypes[];
  };
  const { isAuthenticated, user } = useAuth();
  const member = memberPortalEnabled && isAuthenticated && !!user;
  const [params, setParams] = useSearchParams();
  const [buyInfo, setBuyInfo] = useState<BuyInfo | null>(null);
  const [copied, setCopied] = useState(true);

  const q = params.get('q') ?? '';
  // The field keeps its own value: a URL update runs as a transition, so binding the input
  // straight to `q` would drop fast keystrokes. Only a navigation other than our own typing
  // (Back, «Nullstill», a link) writes the URL's search back into the field — as on /innlegg.
  const [text, setText] = useState(q);
  const navigationType = useNavigationType();
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    setSyncedQ(q);
    if (navigationType !== 'REPLACE' && q !== text) setText(q);
  }
  const levelIndex = LEVEL_PARAM.indexOf(
    (params.get('nivå') ?? '') as (typeof LEVEL_PARAM)[number],
  );
  const difficulty = (levelIndex > 0 ? levelIndex : 0) as 0 | 1 | 2 | 3;
  const rawPlayers = params.get('spillere') ?? 'alle';
  const playerBucket = PLAYER_BUCKETS.some((b) => b.key === rawPlayers) ? rawPlayers : 'alle';
  const filtered = !!q.trim() || difficulty !== 0 || playerBucket !== 'alle';

  function update(changes: Record<string, string | null>, replace = false) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace, preventScrollReset: true });
  }

  function reset() {
    setText('');
    update({ q: null, nivå: null, spillere: null });
  }

  const shown = filterGames(toDisplayGames(games), { query: q, difficulty, playerBucket });

  // Always the bundled art: it is painted on the band's navy with the left half empty for the
  // title. A Studio photo (made for the old full-bleed hero) would sit under white text.
  // An editor's own hero links still show; an internal one replaces «Bli medlem».
  const heroLink = gamesHero?.links?.find((link) => link.url?.startsWith('/')) ?? {
    label: 'Bli medlem',
    url: '/bli-medlem',
  };

  return (
    <div className="dark:bg-darkestblue min-h-[60vh] bg-white">
      <PageTitleBand
        width="content"
        title={gamesHero?.title || 'Brettspill'}
        intro={
          gamesHero?.subtitle ||
          'Et utvalg av spillene vi har på bordet på spillkveldene. Du trenger ikke kunne dem fra før: noen ved bordet forklarer reglene.'
        }
        art={gamesHeroArt}
      >
        <PaperNote icon={<Tag aria-hidden="true" className="h-4 w-4 flex-none" />}>
          {member ? (
            <span>
              Du får <strong>{SPONSOR.discountPercent} % rabatt</strong> hos {SPONSOR.name}. Koden
              kopieres når du trykker «Kjøp».
            </span>
          ) : (
            <>
              <span>
                Medlemmer får <strong>{SPONSOR.discountPercent} % rabatt</strong> hos {SPONSOR.name}
                .
              </span>
              <TextLink to={heroLink.url}>{heroLink.label}</TextLink>
            </>
          )}
        </PaperNote>
      </PageTitleBand>

      <div className="max-w-content text-darkestblue mx-auto flex flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8 dark:text-white">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-6">
            <ChipGroup label="Nivå">
              {DIFFICULTIES.map((d) => (
                <Chip
                  key={d.value}
                  className="flex-none normal-case"
                  active={difficulty === d.value}
                  aria-pressed={difficulty === d.value}
                  onClick={() => update({ nivå: LEVEL_PARAM[d.value] || null })}
                >
                  {d.label}
                </Chip>
              ))}
            </ChipGroup>
            <ChipGroup label="Spillere">
              {PLAYER_BUCKETS.map((b) => (
                <Chip
                  key={b.key}
                  className="flex-none normal-case"
                  active={playerBucket === b.key}
                  aria-pressed={playerBucket === b.key}
                  onClick={() => update({ spillere: b.key === 'alle' ? null : b.key })}
                >
                  {b.label}
                </Chip>
              ))}
            </ChipGroup>
          </div>
          <form role="search" className="lg:w-72" onSubmit={(event) => event.preventDefault()}>
            <Input
              type="search"
              icon="search"
              aria-label="Søk etter spill"
              placeholder="Søk etter spill eller sjanger"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                update({ q: event.target.value }, true);
              }}
            />
          </form>
        </div>

        {/* Always in the DOM, so a screen reader announces the count when a filter is set. */}
        <div
          role="status"
          className={
            filtered ? 'font-body flex flex-wrap items-center justify-between gap-3' : 'sr-only'
          }
        >
          {filtered && (
            <>
              <span>
                <strong>{count(shown.length)}</strong>
                {q.trim() && <> for «{q.trim()}»</>}
              </span>
              <Button variant="tertiary" size="sm" icon="backspace" onClick={reset}>
                Nullstill
              </Button>
            </>
          )}
        </div>

        {shown.length === 0 ? (
          <EmptyState
            variant="inline"
            title="Ingen spill passer"
            body="Prøv et annet ord, eller se alle spillene."
          />
        ) : (
          <section aria-label="Spillene">
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((game) => (
                <li key={game._id} className="flex">
                  <GameCard
                    layout="list"
                    title={game.title}
                    genre={game.genre}
                    description={game.description}
                    image={game.image}
                    difficulty={game.difficulty}
                    time={game.time}
                    players={game.players}
                    buyUrl={safeExternalUrl(game.buyUrl) ?? SPONSOR.url}
                    bggUrl={game.bggUrl}
                    videoUrl={game.videoUrl}
                    sponsor={SPONSOR.name}
                    discountPercent={SPONSOR.discountPercent}
                    discountCode={SPONSOR.discountCode}
                    member={member}
                    onBuy={(info) => {
                      void copyDiscountCode(info).then((ok) => {
                        setCopied(ok);
                        setBuyInfo(info);
                      });
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <BuyConfirmDialog info={buyInfo} copied={copied} onClose={() => setBuyInfo(null)} />
    </div>
  );
}

/** A labelled row of filter chips; on a phone it scrolls sideways instead of wrapping. */
function ChipGroup({ label, children }: { label: string; children: ReactNode }) {
  const labelId = useId();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        id={labelId}
        className="font-heading tracking-heading text-darkestblue/70 flex-none text-xs font-bold uppercase dark:text-white/70"
      >
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="-mr-4 flex gap-2 overflow-x-auto pr-4 sm:mr-0 sm:pr-0"
      >
        {children}
      </div>
    </div>
  );
}
