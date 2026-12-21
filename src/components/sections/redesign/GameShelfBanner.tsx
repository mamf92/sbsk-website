import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { BannerGame } from '../../../sanity/queryHelpers/games';
import { urlFor } from '../../../sanity/sanityImageUrl';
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

const LABEL = 'Se alle spillene våre';

/** How the strip behaves on a phone (below `sm`). Tablets and desktop always get the wrap + tab. */
export type ShelfMobile = 'tab' | 'short' | 'scroll';

/**
 * «Spillhylla»: a strip of the club's own game boxes under the header, with an orange tab
 * «Se alle spillene våre» hanging over the hero. The whole strip is one link to Brettspill, so
 * it is one stop for the keyboard, its name is the tab's text, and the touch target is the whole
 * strip rather than the small tab.
 *
 * From `sm` up the boxes wrap: a row holds as many whole boxes as the screen fits, centred, and
 * the rest fall into a clipped second row. On a phone, `mobile` picks the variant:
 * - `tab`: the same wrap and the full tab.
 * - `short`: the same wrap, with the tab shortened to «Våre spill».
 * - `scroll`: one row you swipe, three whole boxes with half a box cut at each edge, a one-off
 *   nudge (`scroll-hint`) and no tab, so nothing competes with «Neste arrangement».
 */
export function GameShelfBanner({
  games,
  mobile = 'tab',
}: {
  games: BannerGame[];
  mobile?: ShelfMobile;
}) {
  const scroll = mobile === 'scroll';
  const rowRef = useRef<HTMLSpanElement>(null);

  // Start half a box in, so the first box is cut at the left edge as the last one is at the
  // right. From `sm` up the row wraps and does not overflow, so the offset does nothing there.
  useLayoutEffect(() => {
    const row = rowRef.current;
    const first = row?.firstElementChild as HTMLElement | null;
    if (!scroll || !row || !first) return;
    row.scrollLeft = first.offsetWidth / 2;
  }, [scroll, games.length]);

  if (games.length === 0) return null;

  const row = scroll
    ? 'scrollbar-none flex overflow-x-auto overscroll-x-contain gap-x-3 sm:h-36 sm:flex-wrap sm:justify-center sm:gap-x-5 sm:overflow-hidden sm:px-6 lg:h-40'
    : 'flex h-26 flex-wrap justify-center gap-x-3 overflow-hidden px-4 sm:h-36 sm:gap-x-5 sm:px-6 lg:h-40';
  // Three whole boxes and two halves fill the phone's width: 4 boxes + 4 gaps = 100vw.
  const box = scroll
    ? 'w-[calc(25vw-0.75rem)] aspect-square sm:size-28 lg:size-32'
    : 'size-19 sm:size-28 lg:size-32';

  return (
    <div className="bg-darkestblue relative z-10 border-b border-white/15">
      <Link
        to="/våre-spill"
        className="focus-visible:outline-focus-ring relative block no-underline focus-visible:outline-2 focus-visible:-outline-offset-4"
      >
        <span ref={rowRef} className={row}>
          {games.map((game, i) => (
            <span
              key={game._id}
              className={`flex-none py-3.5 sm:py-4 ${scroll ? 'scroll-hint' : ''}`}
            >
              <img
                src={urlFor(game.image).width(256).height(256).fit('crop').auto('format').url()}
                alt=""
                width={128}
                height={128}
                className={`shadow-paper-2 tilt-straighten block border border-black bg-white object-cover ${box} ${TILTS[i % TILTS.length]}`}
              />
            </span>
          ))}
        </span>
        <span
          className={`max-w-shell pointer-events-none absolute inset-x-0 bottom-0 mx-auto justify-end px-4 sm:px-6 ${scroll ? 'hidden sm:flex' : 'flex'}`}
        >
          <span className="font-heading bg-orange text-darkestblue surface-light shadow-2 pointer-events-auto inline-flex translate-y-1/2 items-center gap-1.5 border-2 border-black px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] uppercase">
            {mobile === 'short' ? (
              <>
                <span className="sm:hidden">Våre spill</span>
                <span className="hidden sm:inline">{LABEL}</span>
              </>
            ) : (
              LABEL
            )}
            <ArrowRight aria-hidden="true" className="h-4 w-4 fill-current" />
          </span>
        </span>
        {/* With the tab hidden on a phone, the link still needs its name. */}
        {scroll && <span className="sr-only sm:hidden">{LABEL}</span>}
      </Link>
    </div>
  );
}
