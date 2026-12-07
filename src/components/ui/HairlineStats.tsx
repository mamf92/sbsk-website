import { Link } from 'react-router-dom';

export interface HairlineStat {
  key: string;
  label: string;
  /** `null` when the number could not be read: shown as «–», never as a guessed zero. */
  value: number | null;
  /** Makes the number a link into the page that handles it. */
  to?: string;
  /** Something is waiting: an orange accent bar on the number. Only when the value is not 0. */
  attention?: boolean;
}

/**
 * A row of numbers under a navy title band, split by hairlines: Min side's «Innsjekk · Påmeldt ·
 * Merker», the board portal's «Nye meldinger · Søknader · Ikke betalt». Replaces the tall stat
 * tiles (docs/plans/redesign-member-portal.md, decision 1). Four or fewer; two columns on a phone
 * when there are four.
 */
export function HairlineStats({
  stats,
  label,
}: {
  stats: readonly HairlineStat[];
  label?: string;
}) {
  const wide = stats.length > 3;
  return (
    <dl
      aria-label={label}
      className={`max-w-content mx-auto mt-8 grid border-t border-white/25 px-4 ${
        wide ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
      }`}
    >
      {stats.map((stat, i) => {
        const flagged = stat.attention && stat.value !== null && stat.value > 0;
        const number = (
          <span className="flex items-center gap-2">
            {flagged && <span aria-hidden="true" className="bg-orange h-[0.8em] w-1.5" />}
            {stat.value ?? '–'}
          </span>
        );
        // Hairlines between cells; with four on a phone the third starts a new row.
        const divider = i
          ? wide
            ? `${i % 2 ? 'border-l pl-4' : 'max-sm:pl-0'} sm:border-l sm:pl-6 ${i >= 2 ? 'max-sm:border-t' : ''}`
            : 'border-l pl-4 sm:pl-6'
          : '';
        return (
          <div
            key={stat.key}
            className={`flex flex-col-reverse gap-0.5 border-white/25 py-4 ${divider}`}
          >
            <dt className="font-body text-xs tracking-wide text-white/80 uppercase">
              {stat.label}
            </dt>
            <dd className="font-heading text-h2 leading-none font-extrabold">
              {stat.to ? (
                <Link
                  to={stat.to}
                  aria-label={`${stat.label}: ${stat.value ?? '–'}`}
                  className="focus-visible:outline-focus-ring w-fit underline-offset-4 hover:underline focus-visible:outline-2"
                >
                  {number}
                </Link>
              ) : (
                number
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

HairlineStats.displayName = 'HairlineStats';
