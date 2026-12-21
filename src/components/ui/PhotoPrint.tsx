import type { ReactNode } from 'react';

export type PrintTilt = 'left' | 'right' | 'none';

const TILT: Record<PrintTilt, string> = {
  left: 'tilt-left',
  right: 'tilt-right',
  none: '',
};

/**
 * A photo as a print on cream paper: black hairline, orange hard shadow, a slight tilt. The same
 * paper language as the front page's notes and the footer's Tre på rad, for a photo set in body
 * text (a post) rather than on a navy band (`Polaroid`). Unlike `Polaroid` it keeps the photo's
 * own shape, and the caption is written on the wide bottom edge of the paper, in navy on cream in
 * both themes.
 *
 * `children` is the photo itself; the caller decides its size and crop.
 */
export function PhotoPrint({
  children,
  caption,
  credit,
  tilt = 'none',
  className = '',
}: {
  children: ReactNode;
  caption?: ReactNode;
  credit?: ReactNode;
  tilt?: PrintTilt;
  className?: string;
}) {
  return (
    <figure
      className={`bg-cream text-darkestblue surface-light flex flex-col gap-2 border border-black p-2 shadow-[var(--shadow-accent-2)] sm:p-3 ${TILT[tilt]} ${className}`}
    >
      <div className="relative overflow-hidden border border-black">{children}</div>
      {caption || credit ? (
        <figcaption className="font-body flex flex-col gap-0.5 px-1 pb-0.5 text-sm">
          {caption ? <span className="font-heading font-bold">{caption}</span> : null}
          {credit ? <span className="text-xs opacity-80">{credit}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

PhotoPrint.displayName = 'PhotoPrint';
