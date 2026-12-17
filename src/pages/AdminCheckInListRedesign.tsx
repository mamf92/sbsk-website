import { Link, useLoaderData } from 'react-router-dom';
import { DateStamp } from '../components/ui/DateStamp';
import { SectionHeading } from '../components/ui/SectionHeading';
import { buttonClasses } from '../components/ui/buttonClasses';
import type { adminCheckInListLoader } from '../loaders/admin-portal-loaders';
import { timeRange } from '../utils/eventDateFormat';

/**
 * `/styreportal/innsjekk` in the new design: today's and this week's events as the calendar's
 * date-stamp rows, each with one button into door mode.
 */
export default function AdminCheckInListRedesign() {
  const { events } = useLoaderData<typeof adminCheckInListLoader>();
  return (
    <section aria-labelledby="innsjekk-liste" className="flex flex-col gap-2">
      <SectionHeading id="innsjekk-liste" title="Innsjekk" kicker="I dag og en uke frem" />
      {events.length === 0 ? (
        <p className="font-body py-4">Det er ingen arrangementer i kalenderen den nærmeste uken.</p>
      ) : (
        <ul>
          {events.map((event) => {
            const festival = event._type === 'festival';
            const start = new Date(festival ? `${event.start}T12:00:00Z` : event.start);
            const end = new Date(festival ? `${event.end}T12:00:00Z` : event.end);
            const to = `/styreportal/innsjekk/${encodeURIComponent(event._id)}`;
            return (
              <li
                key={event._id}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-black/15 py-4 last:border-b-0 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-5 dark:border-white/15"
              >
                <DateStamp
                  start={start}
                  end={festival ? end : undefined}
                  className="row-span-2 self-start sm:row-span-1"
                />
                <div className="font-body flex min-w-0 flex-col gap-0.5">
                  <h3 className="font-heading text-h4 font-bold break-words">{event.title}</h3>
                  <span className="text-sm">
                    {[festival ? null : timeRange(start, end, 'nb'), event.location]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <Link
                  to={to}
                  aria-label={`Start innsjekk for ${event.title}`}
                  className={buttonClasses({
                    variant: 'primary',
                    size: 'md',
                    className: 'col-start-2 justify-self-start sm:col-start-3',
                  })}
                >
                  Start innsjekk
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
