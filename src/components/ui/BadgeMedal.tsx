type MedalSize = 'sm' | 'md' | 'lg';

const sizes: Record<MedalSize, { box: string; ring: string; initial: string }> = {
  sm: { box: 'size-14', ring: 'border-[3px]', initial: 'text-h3' },
  md: { box: 'size-24', ring: 'border-4', initial: 'text-h2' },
  lg: { box: 'size-40', ring: 'border-[6px]', initial: 'text-display' },
};

/**
 * A badge as a round medal: its house-style art cropped to a circle (`src/content/badgeArt.ts`).
 * Earned, it sits on an orange ring with a hard shadow. Locked, the art is greyed and an orange
 * arc around it shows how far along the member is. With no art (a badge newer than the bundle)
 * it shows the name's initial.
 *
 * Decorative: the badge's name and state are said next to it (or by the button around it), so
 * the medal itself is `aria-hidden`.
 */
export function BadgeMedal({
  art,
  name,
  earned,
  progress = null,
  target = null,
  size = 'md',
  className = '',
}: {
  art?: string;
  name: string;
  earned: boolean;
  progress?: number | null;
  target?: number | null;
  size?: MedalSize;
  className?: string;
}) {
  const s = sizes[size];
  const share = !earned && target ? Math.min(1, Math.max(0, (progress ?? 0) / target)) : 0;
  return (
    <span aria-hidden="true" className={`relative inline-grid flex-none ${s.box} ${className}`}>
      <span
        className={`bg-darkblue grid place-items-center overflow-hidden rounded-full ${s.ring} ${
          earned
            ? 'border-orange shadow-[4px_4px_0_var(--color-darkestblue)] dark:shadow-[4px_4px_0_var(--color-black)]'
            : 'border-gray-300 dark:border-white/25'
        }`}
      >
        {art ? (
          <img
            src={art}
            alt=""
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover ${earned ? '' : 'opacity-60 grayscale'}`}
          />
        ) : (
          <span
            className={`font-heading font-extrabold ${s.initial} ${earned ? 'text-orange' : 'text-white/50'}`}
          >
            {name.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
      {share > 0 && (
        // pathLength 100 makes the dash a plain percentage, whatever the size.
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 -rotate-90">
          <circle
            cx="50"
            cy="50"
            r="47"
            fill="none"
            pathLength={100}
            strokeWidth={size === 'sm' ? 6 : 5}
            strokeLinecap="round"
            strokeDasharray={`${share * 100} 100`}
            className="stroke-orange"
          />
        </svg>
      )}
    </span>
  );
}

BadgeMedal.displayName = 'BadgeMedal';
