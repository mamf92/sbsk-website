import * as React from 'react';

type ChipRowProps = React.HTMLAttributes<HTMLDivElement> & {
  /**
   * How far the row bleeds to the screen edge on a phone, so the chips scroll under the edge
   * instead of stopping at the page padding. `both` for a row on its own line, `right` for a
   * row that follows a label. Phones only: from `sm` the row wraps and nothing scrolls.
   */
  bleed?: 'both' | 'right';
};

// `overflow-x: auto` forces `overflow-y` to `auto` as well, so the row clips whatever a chip
// does outside its own box: the lift (`translate(-2px, -2px)`), the 2px hard shadow, the press
// (`translate(1px, 1px)`) and the 2px focus ring with its 2px offset. Pressing a chip then
// grew a scrollbar on both axes. The 4px of padding is the room those need; the equal negative
// margin gives the room back, so the row keeps the same footprint in the layout.
const bleedClasses = {
  both: '-mx-4 px-4 sm:-mx-1 sm:px-1',
  right: '-mr-4 pr-4 -ml-1 pl-1 sm:-mr-1 sm:pr-1',
} as const;

/**
 * A row of `Chip`s: scrolls sideways on a phone, wraps from `sm`. Use it for every filter row
 * instead of a bare `overflow-x-auto` flex, which cannot hold a chip's lift.
 */
export function ChipRow({ bleed = 'both', className = '', children, ...props }: ChipRowProps) {
  return (
    <div
      className={[
        '-my-1 flex gap-2 overflow-x-auto py-1',
        'sm:flex-wrap sm:overflow-visible',
        bleedClasses[bleed],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

ChipRow.displayName = 'ChipRow';
