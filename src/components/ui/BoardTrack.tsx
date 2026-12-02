import Meeple from '../../assets/icons/symbols/meeple.svg?react';

/** Above this many steps the track shows tenths instead of one space per step. */
const MAX_SPACES = 12;

/**
 * Progress as spaces on a game board (the season board from the round 3 mockups): one space per
 * step, filled up to where the member is, with a meeple standing on the last one reached. A long
 * goal (25 check-ins) becomes ten spaces of a tenth each.
 *
 * One image to assistive tech, named by `label` («3 av 10 innsjekkinger»).
 */
export function BoardTrack({
  value,
  target,
  label,
  className = '',
}: {
  value: number;
  target: number;
  label: string;
  className?: string;
}) {
  const spaces = target <= MAX_SPACES ? Math.max(1, target) : 10;
  const done =
    target <= MAX_SPACES
      ? Math.min(value, spaces)
      : Math.min(spaces, Math.floor((value / target) * spaces));
  return (
    <div
      role="img"
      aria-label={label}
      className={`grid items-end gap-x-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${spaces}, minmax(0, 1fr))` }}
    >
      <Meeple
        aria-hidden="true"
        // Before the first step the meeple has no space to stand on; it keeps its row so the
        // track does not jump when the first space fills.
        className={`text-orange row-start-1 mb-1 h-6 w-6 justify-self-center fill-current ${
          done === 0 ? 'invisible' : ''
        }`}
        style={{ gridColumnStart: Math.max(1, done) }}
      />
      {Array.from({ length: spaces }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`row-start-2 h-3 border ${
            i < done
              ? 'bg-orange border-darkestblue dark:border-orange'
              : 'border-dashed border-current opacity-40'
          }`}
        />
      ))}
    </div>
  );
}

BoardTrack.displayName = 'BoardTrack';
