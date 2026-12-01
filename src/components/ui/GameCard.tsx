import * as React from 'react';
import { buttonClasses } from './buttonClasses';
import { FactsStrip } from './FactsStrip';
import Signal from '../../assets/icons/symbols/signal.svg?react';
import Clock from '../../assets/icons/symbols/clock.svg?react';
import Players from '../../assets/icons/symbols/players.svg?react';
import Tag from '../../assets/icons/symbols/tag.svg?react';
import ExternalLink from '../../assets/icons/symbols/external-link.svg?react';
import BoardGameGeek from '../../assets/icons/brands/boardgamegeek.svg?react';
import YouTube from '../../assets/icons/brands/youtube.svg?react';
import { safeExternalUrl } from '../../utils/safeUrl';

export interface BuyInfo {
  title: string;
  sponsor: string;
  discountCode: string;
  buyUrl: string;
}

type GameCardProps = {
  title: string;
  genre?: string;
  description?: string;
  /** A resolved image URL — either a Sanity `urlFor(...)` string or a local asset import. */
  image?: string;
  difficulty: 1 | 2 | 3;
  time: string;
  timeUnit?: string;
  players: string;
  playersUnit?: string;
  buyUrl: string;
  bggUrl?: string;
  videoUrl?: string;
  sponsor: string;
  discountPercent: number;
  discountCode: string;
  /** From the real session (`useAuth().isAuthenticated`), not local review state. */
  member: boolean;
  /**
   * Fires instead of the plain navigation when `member` is true — the caller owns the
   * copy-code / confirm / redirect flow (the Brettspill pages' `BuyConfirmDialog`).
   */
  onBuy?: (info: BuyInfo) => void;
  /**
   * `tile` (default): photo on top at every width, the discount line under the buy button.
   * `list`: the new design's Brettspill grid — the card rests on `--shadow-2`, the page says the
   * discount once instead of every card, and on a phone the photo sits beside the title as a
   * row, so seventeen games are not seventeen screen-high photos.
   */
  layout?: 'tile' | 'list';
};

// `Avansert`, not `Vanskelig` (#223) — the pip meter says how demanding the game is to learn,
// which "advanced" names without implying the game is a slog. Must stay in step with
// `DIFFICULTIES` in `sections/gameCollection.ts`: the filter chip and the card's own label read the same
// number, so two spellings of it would look like two different scales.
const DIFFICULTY_LABEL = { 1: 'Lett', 2: 'Middels', 3: 'Avansert' } as const;

export function GameCard({
  title,
  genre,
  description,
  image,
  difficulty,
  time,
  timeUnit = 'min',
  players,
  playersUnit = 'spillere',
  buyUrl,
  bggUrl,
  videoUrl,
  sponsor,
  discountPercent,
  discountCode,
  member,
  onBuy,
  layout = 'tile',
}: GameCardProps) {
  const list = layout === 'list';
  const difficultyLabel = DIFFICULTY_LABEL[difficulty];
  // CMS URLs, checked at render time: Studio validation does not cover API writes.
  const buyHref = safeExternalUrl(buyUrl);
  const bggHref = safeExternalUrl(bggUrl);
  const videoHref = safeExternalUrl(videoUrl);
  const buyLabel = member ? `Kjøp med −${discountPercent} % rabatt` : `Kjøp hos ${sponsor}`;

  function handleBuy(event: React.MouseEvent<HTMLAnchorElement>) {
    if (member && onBuy) {
      event.preventDefault();
      // Only reachable from the buy link, which only renders with a safe `buyHref`.
      if (buyHref) onBuy({ title, sponsor, discountCode, buyUrl: buyHref });
    }
  }

  return (
    // No `lift-card`: nothing on this article is pressable — the three calls-to-action inside
    // are, and each lifts on its own. "Lift is for things you press. It is not decoration."
    // (docs/DESIGN_LANGUAGE.md). It carried one anyway, which also meant hovering a button
    // travelled the card 3px and the button 2px on two different clocks.
    //
    // `surface-*` is legal here now that it does not lift: the buttons cast onto this fill, and
    // it is white in light mode and darkblue in dark, so the tone has to flip with the theme.
    <article
      className={`dark:bg-darkblue surface-light dark:surface-dark text-darkestblue w-full border border-black bg-white dark:border-white dark:text-white ${
        list
          ? 'grid grid-cols-[6.5rem_1fr] shadow-[var(--shadow-2)] sm:flex sm:flex-col'
          : 'flex flex-col'
      }`}
    >
      <div
        className={`bg-darkblue relative aspect-square overflow-hidden border-black dark:border-white ${
          list ? 'border-r sm:border-r-0 sm:border-b' : 'border-b'
        }`}
      >
        {image ? (
          <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold tracking-[0.08em] text-white uppercase opacity-70">
            Spillfoto
          </span>
        )}
        {member && (
          <span
            className={`bg-orange text-darkestblue absolute top-3 right-0 px-3 py-1.5 text-xs font-bold tracking-[0.03em] ${
              list ? 'max-sm:hidden' : ''
            }`}
          >
            −{discountPercent}% MEDLEM
          </span>
        )}
      </div>

      <div className={list ? 'self-center p-3 sm:self-auto sm:px-4 sm:pt-4 sm:pb-0' : 'px-4 pt-4'}>
        {genre && (
          <p
            className={`m-0 text-xs font-bold tracking-[0.04em] uppercase ${
              // darkorange on white is under 4.5:1; the list layout is axe-scanned, so it
              // takes the darker orange (and the light one on navy).
              list ? 'text-darkestorange dark:text-orange' : 'text-darkorange'
            }`}
          >
            {genre}
          </p>
        )}
        <h3 className="font-heading text-h3 mt-1 mb-0 font-bold">{title}</h3>
      </div>

      <div
        className={`flex flex-1 flex-col px-4 pb-4 ${
          list
            ? 'col-span-2 border-t border-black pt-3 sm:border-t-0 sm:pt-0 dark:border-white'
            : ''
        }`}
      >
        {description && (
          <p
            className={`mb-0 text-base leading-normal text-gray-500 dark:text-gray-300 ${
              list ? 'sm:mt-1.5' : 'mt-1.5'
            }`}
          >
            {description}
          </p>
        )}

        <FactsStrip
          facts={[
            {
              key: 'difficulty',
              icon: <Signal aria-hidden="true" className="h-[18px] w-[18px] fill-current" />,
              content: (
                <span
                  className="flex gap-[3px]"
                  role="img"
                  aria-label={`Vanskelighetsgrad: ${difficultyLabel}`}
                >
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      aria-hidden="true"
                      className={
                        'h-[9px] w-[9px] border ' +
                        (n <= difficulty
                          ? 'border-darkorange bg-orange'
                          : 'border-darkestblue bg-transparent dark:border-white')
                      }
                    />
                  ))}
                </span>
              ),
            },
            {
              key: 'time',
              icon: <Clock aria-hidden="true" className="h-[18px] w-[18px] fill-current" />,
              content: (
                <span className="font-heading text-xs font-bold">
                  {time} {timeUnit}
                </span>
              ),
            },
            {
              key: 'players',
              icon: (
                <Players
                  aria-hidden="true"
                  className="h-[18px] w-[18px] fill-none stroke-current"
                />
              ),
              content: (
                <span className="font-heading text-xs font-bold">
                  {players} {playersUnit}
                </span>
              ),
            },
          ]}
        />

        <div className="mt-auto flex flex-col gap-2.5">
          {buyHref && (
            <a
              href={buyHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleBuy}
              className={buttonClasses({
                variant: 'primary',
                size: 'md',
                className: 'border-orange w-full border font-bold tracking-[0.02em]',
              })}
            >
              {member && <Tag aria-hidden="true" className="h-[15px] w-[15px]" />}
              {buyLabel}
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
            </a>
          )}
          {!list && (
            <p className="m-0 text-center text-sm text-gray-500 dark:text-gray-300">
              {member ? (
                'Rabattkoden legges inn automatisk i kassen'
              ) : (
                <>
                  Medlemmer får{' '}
                  <b className="text-darkestorange dark:text-orange font-heading">
                    {discountPercent}&thinsp;% rabatt
                  </b>{' '}
                  hos {sponsor}
                </>
              )}
            </p>
          )}
          {/* Two on one row under the full-width buy link, never three across (#223): at the
              290px the grid tracks bottom out at, a third would leave each button too narrow
              for its label. Both `flex-1`, so one on its own still spans the row rather than
              sitting off to one side. The BGG mark is a wordmark and needs no label; the video
              link takes one, because a bare play button does not say what it plays. */}
          {(bggHref || videoHref) && (
            <div className="mt-1 flex gap-2">
              {bggHref && (
                <a
                  href={bggHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Se på BoardGameGeek"
                  aria-label="Se på BoardGameGeek"
                  className={buttonClasses({
                    variant: 'outline',
                    size: 'md',
                    className: 'min-w-11 flex-1',
                  })}
                >
                  <BoardGameGeek aria-hidden="true" className="h-5 w-auto fill-current" />
                </a>
              )}
              {videoHref && (
                <a
                  href={videoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Se reglene forklart på video"
                  className={buttonClasses({
                    variant: 'outline',
                    size: 'md',
                    className: 'min-w-11 flex-1 text-xs font-bold',
                  })}
                >
                  <YouTube aria-hidden="true" className="h-[18px] w-auto fill-current" />
                  Se reglene
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
