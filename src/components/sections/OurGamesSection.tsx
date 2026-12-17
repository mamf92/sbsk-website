import * as React from 'react';
import { Button } from '../ui/Buttons';
import { Chip } from '../ui/Chip';
import { Input } from '../ui/Input';
import EmptyState from '../ui/EmptyState';
import { GameCard, type BuyInfo } from '../ui/GameCard';
import { HeroImage } from '../ui/HeroImage';
import { HeroLinks, type HeroLink } from '../ui/HeroLinks';
import { useAuth } from '../../hooks/authContext/authContext';
import type { GameTypes } from '../../sanity/queryHelpers/games';
import type { GamesHeroTypes } from '../../sanity/queryHelpers/games-hero';
import { safeExternalUrl } from '../../utils/safeUrl';
import {
  DIFFICULTIES,
  PLAYER_BUCKETS,
  SPONSOR,
  copyDiscountCode,
  filterGames,
  toDisplayGames,
} from './gameCollection';
import { BuyConfirmDialog } from '../ui/BuyConfirmDialog';

interface OurGamesProps {
  gamesHero?: GamesHeroTypes | null;
  games: GameTypes[];
}

// What the hero points at when the Studio has none set. Same shape as the editable field, so
// turning the default into a real edit is a copy of these two values (#255).
const GAMES_HERO_LINKS: HeroLink[] = [{ label: 'Bli medlem', url: '/bli-medlem' }];

export default function OurGamesSection({ gamesHero, games }: OurGamesProps) {
  const { isAuthenticated } = useAuth();
  const [query, setQuery] = React.useState('');
  const [difficulty, setDifficulty] = React.useState<0 | 1 | 2 | 3>(0);
  const [playerBucket, setPlayerBucket] = React.useState('alle');
  const [buyInfo, setBuyInfo] = React.useState<BuyInfo | null>(null);

  const gameList = toDisplayGames(games);
  const filteredGames = filterGames(gameList, { query, difficulty, playerBucket });

  function clearFilters() {
    setQuery('');
    setDifficulty(0);
    setPlayerBucket('alle');
  }

  const [copied, setCopied] = React.useState(true);

  async function handleBuy(info: BuyInfo) {
    setCopied(await copyDiscountCode(info));
    setBuyInfo(info);
  }

  return (
    <div className="flex flex-col">
      <GamesHero gamesHero={gamesHero} />

      <div className="max-w-content content-gutter:px-0 mx-auto flex w-full flex-col gap-6 px-2 py-8">
        <Input
          type="search"
          icon="search"
          aria-label="Søk etter spill"
          placeholder="Søk etter spill…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <div className="flex flex-col gap-4">
          <FilterRow label="Vanskelighetsgrad">
            {DIFFICULTIES.map((d) => (
              <Chip
                key={d.value}
                active={difficulty === d.value}
                onClick={() => setDifficulty(d.value)}
              >
                {d.label}
              </Chip>
            ))}
          </FilterRow>
          <FilterRow label="Antall spillere">
            {PLAYER_BUCKETS.map((b) => (
              <Chip
                key={b.key}
                active={playerBucket === b.key}
                onClick={() => setPlayerBucket(b.key)}
              >
                {b.label}
              </Chip>
            ))}
          </FilterRow>
        </div>

        {filteredGames.length === 0 ? (
          <EmptyState
            variant="inline"
            title="Ingen spill matcher søket"
            body="Prøv et annet søkeord eller nullstill filtrene."
            action={
              <Button variant="primary" size="lg" icon="backspace" onClick={clearFilters}>
                Fjern filtre
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] items-stretch gap-5">
            {/* No scroll reveal here: a grid of seventeen cards
                arriving one by one read as the page still loading, not as polish. */}
            {filteredGames.map((game) => (
              <GameCard
                key={game._id}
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
                member={isAuthenticated}
                onBuy={handleBuy}
              />
            ))}
          </div>
        )}
      </div>

      <BuyConfirmDialog info={buyInfo} copied={copied} onClose={() => setBuyInfo(null)} />
    </div>
  );
}

/**
 * The caption sits on its own line above its chips (#223). Inline, it ate ~82px of a 320px
 * viewport before the first chip, which pushed both four-chip rows onto two lines each and left
 * the filters reading as four rows of unlabelled buttons. Stacked at every width rather than
 * only on mobile: the caption then lines up with the chips under it instead of floating beside
 * a row whose height it does not share.
 *
 * `<fieldset>`/`<legend>` would be the semantic pairing, but these are `aria-pressed` buttons
 * rather than form controls, and a legend on a non-form group announces as one anyway — so the
 * caption is associated the way the chips are grouped: `role="group"` named by the caption's id.
 */
function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  const captionId = React.useId();
  return (
    <div className="flex flex-col gap-2">
      <span
        id={captionId}
        className="text-xs font-bold tracking-[0.06em] text-gray-500 uppercase dark:text-gray-300"
      >
        {label}
      </span>
      <div role="group" aria-labelledby={captionId} className="flex flex-wrap items-center gap-2">
        {children}
      </div>
    </div>
  );
}

function GamesHero({ gamesHero }: { gamesHero?: GamesHeroTypes | null }) {
  const title = gamesHero?.title || 'Brettspill';
  const subtitle =
    gamesHero?.subtitle ||
    'Sjekk ut spillene i samlingen vår. Som medlem får du rabatt hos vår samarbeidspartner Outland.';
  return (
    <div className="relative flex h-[calc(62vh)] flex-col items-center justify-center p-4">
      <div className="absolute inset-0 overflow-clip">
        {/* LCP element on /våre-spill, the same way the home hero is on / (#222). */}
        <HeroImage image={gamesHero?.image} priority className="hero-drift" />
      </div>
      <div className="absolute inset-0 flex h-[calc(62vh)] flex-col justify-center bg-white/50 p-4 dark:bg-black/50">
        <div className="max-w-content mx-auto flex w-full flex-col items-start gap-6">
          <div className="max-w-form flex flex-col items-start gap-3">
            <h1 className="text-darkestblue font-heading text-h1 text-left font-bold dark:text-white">
              {title}
            </h1>
            <p className="text-darkestblue text-left text-lg font-normal dark:text-white">
              {subtitle}
            </p>
          </div>
          <HeroLinks links={gamesHero?.links} fallback={GAMES_HERO_LINKS} />
        </div>
      </div>
    </div>
  );
}
