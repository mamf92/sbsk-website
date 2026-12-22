/**
 * The one hover every icon-only control shares: a fixed square that lifts up-left onto the hard
 * offset shadow, with the focus ring on the same square. Before this the burger had it, the
 * theme toggle had it only because it was a text `Button` with an icon beside the text, and the
 * add-to-calendar button stretched to the full height of its card, so its hover lifted a whole
 * strip of the card rather than a button.
 *
 * `NavMenuButton` composes `iconButtonClasses` rather than `IconButton`, because its bars are
 * an animation, not an icon from the map.
 */
const base =
  'inline-flex flex-none cursor-pointer items-center justify-center ' +
  'rounded-none lift ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ' +
  'focus-visible:outline-focus-ring ' +
  'disabled:cursor-not-allowed disabled:opacity-40';

// Same numbers as `Button`'s heights (`--spacing-control-*`), so the two line up in a row.
const sizes = {
  sm: 'size-control-sm',
  md: 'size-control-md',
} as const;

export type IconButtonSize = keyof typeof sizes;

const variants = {
  // No fill: draws in the surface's own text colour, and the shadow is what shows the box.
  ghost: 'border-0 bg-transparent text-current',
  // A hairline box in the surface's ink, for controls that must read as buttons without a
  // pointer to hover them (the door's guest stepper on a phone).
  outline: 'bg-transparent text-current border-2 border-current',
  // A navy square that keeps its fill on hover, for controls on a near-black layer such as
  // the photo viewer's scrim: a `ghost` box has no fill, so on hover only the shadow showed
  // and the lifted square looked like a hole in the background. Same fill as the viewer's
  // arrows (`Button` `tertiary`).
  filled: 'border-0 bg-darkblue text-white',
  // The header's filled square, the same fills as `Button`'s `toggle` (see buttonClasses.ts).
  toggle:
    'border-0 bg-darkestblue text-white not-disabled:hover:bg-darkblue ' +
    'dark:bg-orange dark:text-darkblue dark:not-disabled:hover:bg-darkorange',
} as const;

export type IconButtonVariant = keyof typeof variants;

export function iconButtonClasses({
  variant = 'ghost',
  size = 'md',
  className = '',
}: { variant?: IconButtonVariant; size?: IconButtonSize; className?: string } = {}) {
  return [base, sizes[size], variants[variant], className].filter(Boolean).join(' ');
}
