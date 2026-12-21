import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BannerGame } from '../../../sanity/queryHelpers/games';
import { urlFor } from '../../../sanity/sanityImageUrl';
import { recordScrollHintPlay, shouldPlayScrollHint } from '../../../utils/scrollHintLimit';
import ArrowRight from '../../../assets/icons/arrows/arrowright.svg?react';

/** Each box sits a little crooked, in a repeating pattern so neighbours never lean the same way. */
const TILTS = [
  'tilt-left-lg',
  'tilt-right',
  'tilt-left',
  'tilt-right-lg',
  'tilt-left',
  'tilt-right-lg',
  'tilt-left-lg',
  'tilt-right',
];

/**
 * «Spillhylla»: a strip of the club's own game boxes under the header. The whole strip is one
 * link to Brettspill, so it is one stop for the keyboard and the touch target is the whole strip.
 * Its name is «Våre spill», the text of the orange tab.
 *
 * On a phone (below `sm`) the strip is one row you swipe: three whole boxes with half a box cut at
 * each edge, and a nudge (`scroll-hint`, first two visits only) so it is clear the row scrolls. The tab is only
 * for screen readers there, so nothing competes with «Neste arrangement» (Martin, 21 Dec 2026).
 *
 * From `sm` up the boxes wrap: a row holds as many whole boxes as the screen fits, centred, the
 * rest fall into a clipped second row, and the tab hangs over the hero.
 */
export function GameShelfBanner({ games }: { games: BannerGame[] }) {
  const rowRef = useRef<HTMLSpanElement>(null);
  // The nudge plays on the first two visits only, then the row stands still (localStorage).
  const [playHint] = useState(shouldPlayScrollHint);

  useEffect(() => {
    if (playHint && games.length > 0) recordScrollHintPlay();
  }, [playHint, games.length]);

  // Start half a box in, so the first box is cut at the left edge as the last one is at the
  // right. From `sm` up the row wraps and does not overflow, so the offset does nothing there.
  useLayoutEffect(() => {
    const row = rowRef.current;
    const first = row?.firstElementChild as HTMLElement | null;
    if (!row || !first) return;
    row.scrollLeft = first.offsetWidth / 2;
  }, [games.length]);

  if (games.length === 0) return null;

  return (
    <div className="bg-darkestblue relative z-10 border-b border-white/15">
      <Link
        to="/våre-spill"
        className="focus-visible:outline-focus-ring relative block no-underline focus-visible:outline-2 focus-visible:-outline-offset-4"
      >
        <span
          ref={rowRef}
          className="flex scrollbar-none gap-x-3 overflow-x-auto overscroll-x-contain sm:h-36 sm:flex-wrap sm:justify-center sm:gap-x-5 sm:overflow-hidden sm:px-6 lg:h-40"
        >
          {games.map((game, i) => (
            <span
              key={game._id}
              className={
                playHint ? 'scroll-hint flex-none py-3.5 sm:py-4' : 'flex-none py-3.5 sm:py-4'
              }
            >
              <img
                src={urlFor(game.image).width(256).height(256).fit('crop').auto('format').url()}
                alt=""
                width={128}
                height={128}
                // Three whole boxes and two halves fill a phone: 4 boxes + 4 gaps = 100vw.
                className={`shadow-paper-2 tilt-straighten block aspect-square w-[calc(25vw-0.75rem)] border border-black bg-white object-cover sm:size-28 lg:size-32 ${TILTS[i % TILTS.length]}`}
              />
            </span>
          ))}
        </span>
        <span className="max-w-shell pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex justify-end px-4 sm:px-6">
          <span className="font-heading bg-orange text-darkestblue surface-light shadow-2 pointer-events-auto inline-flex translate-y-1/2 items-center gap-1.5 border-2 border-black px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] uppercase max-sm:sr-only">
            Våre spill
            <ArrowRight aria-hidden="true" className="h-4 w-4 fill-current" />
          </span>
        </span>
      </Link>
    </div>
  );
}
