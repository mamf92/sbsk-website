import * as React from 'react';

type TagProps = React.HTMLAttributes<HTMLSpanElement> & {
  tone?: 'blue' | 'orange' | 'success' | 'danger' | 'quiet';
};

// Same API as the redesign proof of concept's `Tag`, styled in the current look: a flat,
// square, uppercase label. The reskin swaps the classes, not the callers.
const base =
  'font-heading inline-flex w-fit items-center rounded-none px-2 py-0.5 text-xs font-bold tracking-[0.14em] uppercase';

const tones = {
  blue: 'bg-darkblue text-white',
  orange: 'bg-orange text-darkestblue',
  success: 'bg-success text-white',
  // A state that has stopped something, such as a deactivated member. White on `--color-error`
  // measures 6.3:1.
  danger: 'bg-error text-white',
  // A hairline in the surface's own ink: a fact on a dense list row that should not shout
  // (the board's member list: «Styret», «Ingen konto»).
  // `!` because Tailwind orders same-property utilities itself; the base's would win otherwise.
  quiet:
    'border border-current/40 bg-transparent py-0! tracking-normal! normal-case! font-semibold!',
} as const;

/** A short label on an event or a programme item: its format, an edition, a state. */
export const Tag = React.forwardRef<HTMLSpanElement, TagProps>(
  ({ tone = 'blue', className = '', children, ...props }, ref) => (
    <span ref={ref} className={[base, tones[tone], className].join(' ')} {...props}>
      {children}
    </span>
  ),
);

Tag.displayName = 'Tag';
