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

/**
 * «Spillhylla»: a strip of the club's own game boxes under the header, with an orange tab
 * «Se alle spillene våre» hanging over the hero. The whole strip is one link to Brettspill, so
 * it is one stop for the keyboard, its name is the tab's text, and the touch target is the whole
 * strip rather than the small tab.
 *
 * The boxes wrap: a row holds as many whole boxes as the screen fits, centred, and the rest fall
 * into a clipped second row. So no box is cut at the edge and nothing scrolls sideways.
 */
export function GameShelfBanner({ games }: { games: BannerGame[] }) {
  if (games.length === 0) return null;
  return (
    <div className="bg-darkestblue relative z-10 border-b border-white/15">
      <Link
        to="/våre-spill"
        className="focus-visible:outline-focus-ring relative block no-underline focus-visible:outline-2 focus-visible:-outline-offset-4"
      >
        <span className="flex h-26 flex-wrap justify-center gap-x-3 overflow-hidden px-4 sm:h-36 sm:gap-x-5 sm:px-6 lg:h-40">
          {games.map((game, i) => (
            <span key={game._id} className="flex-none py-3.5 sm:py-4">
              <img
                src={urlFor(game.image).width(256).height(256).fit('crop').auto('format').url()}
                alt=""
                width={128}
                height={128}
                className={`shadow-paper-2 tilt-straighten block size-19 border border-black bg-white object-cover sm:size-28 lg:size-32 ${TILTS[i % TILTS.length]}`}
              />
            </span>
          ))}
        </span>
        <span className="max-w-shell pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex justify-end px-4 sm:px-6">
          <span className="font-heading bg-orange text-darkestblue surface-light shadow-2 pointer-events-auto inline-flex translate-y-1/2 items-center gap-1.5 border-2 border-black px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] uppercase">
            Se alle spillene våre
            <ArrowRight aria-hidden="true" className="h-4 w-4 fill-current" />
          </span>
        </span>
      </Link>
    </div>
  );
}
