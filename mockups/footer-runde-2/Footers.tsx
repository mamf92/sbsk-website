import type { ReactNode } from 'react';
import { Brand, BottomStrip, FooterList } from './pieces';
import { TrePaRadNote } from './TrePaRadNote';
import type { Initial } from './TrePaRadNote';

/** A cream note pinned to the navy band, the Oppslagstavla look (NoticeBoard, PaperNote). */
function PinnedNote({ pin, tilt, children }: { pin: string; tilt: string; children: ReactNode }) {
  return (
    <div
      className={`bg-cream text-darkestblue surface-light relative border border-black px-4 pt-5 pb-3 shadow-[var(--shadow-accent-2)] ${tilt}`}
    >
      <span
        aria-hidden="true"
        className={`absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rounded-full border-2 border-black ${pin}`}
      />
      {children}
    </div>
  );
}

/**
 * 1 · «Oppslagstavla». Today's darkest-navy band and orange rule, but every block is a note
 * pinned to it, like the front page's notice board: the links on two notes, the game on the
 * third. The game is not an extra in the footer; it is one more note on the board.
 */
export function FooterOppslagstavla({ initial }: { initial?: Initial }) {
  return (
    <footer
      lang="nb"
      className="bg-darkestblue surface-dark border-orange font-body w-full overflow-x-clip border-t-4 text-white"
    >
      <div className="max-w-shell mx-auto flex flex-col gap-8 px-4 py-8 sm:px-6 lg:py-10">
        <Brand ink="light" />
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_19rem] lg:gap-8">
          <PinnedNote pin="bg-orange" tilt="tilt-left">
            <FooterList list="klubben" ink="dark" split always />
          </PinnedNote>
          <PinnedNote pin="bg-darkblue" tilt="tilt-right">
            <FooterList list="partnere" ink="dark" />
          </PinnedNote>
          <PinnedNote pin="bg-darkorange" tilt="tilt-left">
            <FooterList list="kontakt" ink="dark" />
          </PinnedNote>
          <TrePaRadNote
            headingId="trp-1"
            initial={initial}
            pin="bg-orange"
            className="bg-cream tilt-right shadow-[var(--shadow-accent-2)] max-lg:max-w-none sm:max-lg:col-span-2"
          />
        </div>
      </div>
      <BottomStrip />
    </footer>
  );
}

/**
 * 2 · «Oransje bord». The whole footer in the brand's orange, navy ink, a navy rule on top and
 * a navy strip below. The game is the table on the left (cream note on a hard navy shadow); the
 * brand and the three lists sit beside it. The die gets a navy tile, or it would vanish.
 */
export function FooterOransje({ initial }: { initial?: Initial }) {
  return (
    <footer lang="nb" className="font-body w-full overflow-x-clip">
      <div className="bg-orange text-darkestblue surface-light border-darkestblue border-t-4">
        <div className="max-w-shell mx-auto grid grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-center lg:gap-14 lg:py-10">
          {/* Lists first in the DOM, so the keyboard and a phone reach the links first. */}
          <div className="flex min-w-0 flex-col gap-6 lg:order-2">
            <Brand ink="dark" tile />
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">
              <FooterList list="klubben" ink="dark" />
              <FooterList list="partnere" ink="dark" />
              <FooterList list="kontakt" ink="dark" className="col-span-2 lg:col-span-1" />
            </div>
          </div>
          <div className="flex justify-center lg:order-1 lg:justify-start">
            <TrePaRadNote
              headingId="trp-2"
              initial={initial}
              pin="bg-darkblue"
              className="bg-cream shadow-4 tilt-left"
            />
          </div>
        </div>
      </div>
      <BottomStrip band />
    </footer>
  );
}

/**
 * 3 · «Midtbordet». A paper footer that follows the theme: cream with navy ink in light mode,
 * navy with white ink in dark mode, under the orange rule. The game is the table in the middle
 * of the room, with contact on the left and the page lists on the right.
 */
export function FooterMidtbordet({ initial }: { initial?: Initial }) {
  return (
    <footer lang="nb" className="font-body w-full overflow-x-clip">
      <div className="bg-cream text-darkestblue surface-light dark:bg-darkblue dark:surface-dark border-orange border-t-4 dark:text-white">
        <div className="max-w-shell mx-auto grid grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_minmax(0,22rem)_1fr] lg:items-start lg:gap-10 lg:py-10">
          <div className="flex min-w-0 flex-col gap-6">
            <Brand ink="theme" />
            <FooterList list="kontakt" ink="theme" />
          </div>
          <div className="grid grid-cols-2 gap-x-6 lg:order-3 lg:justify-self-end">
            <FooterList list="klubben" ink="theme" />
            <FooterList list="partnere" ink="theme" />
          </div>
          <div className="flex justify-center lg:order-2">
            <TrePaRadNote
              headingId="trp-3"
              initial={initial}
              pin="bg-orange"
              className="dark:bg-cream tilt-right bg-white shadow-[var(--shadow-accent-2)]"
            />
          </div>
        </div>
      </div>
      <BottomStrip band />
    </footer>
  );
}
