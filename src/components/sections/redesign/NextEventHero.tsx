import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { SanityImageSource } from '@sanity/image-url';
import type { CalendarEventTypes } from '../../../sanity/queryHelpers/events';
import { HeroImage } from '../../ui/HeroImage';
import { Polaroid } from '../../ui/Polaroid';
import { NoticeLine } from '../../ui/NoticeLine';
import { Eyebrow } from '../../ui/Eyebrow';
import { buttonClasses } from '../../ui/buttonClasses';
import { TextLink } from '../../ui/TextLink';
import { countdownLabel } from '../../../utils/eventHighlights';
import { calendarEventIcs } from '../../../utils/eventIcs';
import { AddToCalendar } from '../../ui/AddToCalendar';
import { googleMapsUrl } from '../../../utils/mapUrl';
import { useEventLink } from '../../../hooks/useEventLink';
import { siteUrl } from '../../../utils/siteUrl';
import {
  dayOfMonth,
  formatDayLong,
  osloDateKey,
  osloDaysBetween,
  TIME_ZONE,
  monthAbbreviation,
  timeRange,
} from '../../../utils/eventDateFormat';
import { eventCategory } from './eventStyles';
import Clock from '../../../assets/icons/symbols/clock.svg?react';
import Pin from '../../../assets/icons/symbols/locationpin.svg?react';
import Meeple from '../../../assets/icons/symbols/meeple.svg?react';

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The calendar entry: the event, or a festival as one all-day entry over all its days. */
function heroIcs(
  event: CalendarEventTypes,
  headline?: { title: string; end?: Date; href?: string | null },
) {
  const ics = calendarEventIcs(event, siteUrl());
  const start = new Date(event.eventStartTime);
  if (!headline?.end || osloDaysBetween(start, headline.end) <= 0) return ics;
  return {
    ...ics,
    title: headline.title,
    start,
    end: headline.end,
    allDayDate: osloDateKey(start),
    allDayEndDate: osloDateKey(headline.end),
    url: headline.href ? `${siteUrl().replace(/\/$/, '')}${headline.href}` : ics.url,
    uid: headline.href ?? ics.uid,
  };
}

/** «28.–30. januar»: a festival's days at poster size, without the year. */
function dateSpan(start: Date, end: Date) {
  return new Intl.DateTimeFormat('nb-NO', {
    day: 'numeric',
    month: 'long',
    timeZone: TIME_ZONE,
  }).formatRange(start, end);
}

/**
 * The new front page's hero: the next event IS the hero. Its date at poster size, time and
 * place, «Legg i kalenderen», and the «bare møt opp» promise; beside it the club's latest news
 * (`note`), or, when there is none, a polaroid of the club's hero photo with a «Første gang?»
 * sticker. A ticker under it lists what comes after.
 *
 * `member` swaps the visitor's actions and promise for the member's own (greeting, sign-up, who
 * is coming) and the sticker text.
 */
export function NextEventHero({
  next,
  later,
  failed = false,
  photo,
  now,
  member,
  note,
  headline,
}: {
  next: CalendarEventTypes | null;
  /** The events could not be fetched: say so rather than «not entered yet». */
  failed?: boolean;
  later: CalendarEventTypes[];
  photo?: SanityImageSource | null;
  now: Date;
  member?: { eyebrow: string; greeting: ReactNode; actions: ReactNode; sticker: string };
  /** The club's latest news, pinned in the photo's place (a `NoticeNote`). */
  note?: ReactNode;
  /**
   * «Neste arrangement», then what it is, then when. `title` names it
   * («Spillkveld», «Board Game Masters»); `end` is a festival's last day, so the date
   * reads as a range («28.–30. januar»), and «Legg i kalenderen» saves the whole span;
   * `href` is the festival's page.
   */
  headline?: { title: string; end?: Date; href?: string | null };
}) {
  const eventLink = useEventLink();
  const start = next ? new Date(next.eventStartTime) : null;
  const end = next ? new Date(next.eventEndTime) : null;
  const isNight = next?.category === 'spillkveld' && !next.festivalDay;
  return (
    <section
      aria-labelledby="neste-arrangement"
      className="bg-darkblue surface-dark dot-pattern relative overflow-hidden text-white"
    >
      <div
        className={`max-w-shell relative mx-auto grid items-center gap-10 px-4 pt-8 pb-10 sm:px-6 lg:pt-12 lg:pb-14 ${
          // Event 55 / news 45, so the note is a section rather than an aside.
          note
            ? 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]'
            : 'lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]'
        }`}
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Eyebrow>
              <span id="neste-arrangement">
                {member?.eyebrow ??
                  (headline || (next && !isNight) ? 'Neste arrangement' : 'Neste spillkveld')}
              </span>
            </Eyebrow>
            {start && (
              <span className="font-heading text-sm font-bold text-white/80">
                {countdownLabel(start, now)}
              </span>
            )}
          </div>
          {member?.greeting}
          {next?.frontPageNotice?.trim() && (
            // «Beskjed på forsiden»: the one-off news about this night (cancelled, new venue),
            // where everyone who checks «is there something tonight?» will see it.
            <NoticeLine>{next.frontPageNotice.trim()}</NoticeLine>
          )}
          {next && start && end ? (
            <>
              {headline && <p className="font-heading text-h2 -mb-3 font-bold">{headline.title}</p>}
              <p className="font-heading text-poster font-extrabold">
                {headline?.end && osloDaysBetween(start, headline.end) > 0
                  ? dateSpan(start, headline.end)
                  : capitalise(formatDayLong(start, 'nb'))}
              </p>
              {!isNight && !headline && (
                <p className="font-heading text-h2 -mt-2 font-bold">{next.title}</p>
              )}
              <div className="font-body flex flex-col gap-2 text-lg">
                <span className="inline-flex items-center gap-2.5">
                  <Clock
                    aria-hidden="true"
                    className="text-orange h-5 w-5 flex-none fill-current"
                  />
                  {next.allDay ? 'Hele dagen' : timeRange(start, end)}
                </span>
                {next.location && (
                  <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <Pin
                      aria-hidden="true"
                      className="text-orange h-5 w-5 flex-none fill-current"
                    />
                    {next.location}
                    <a
                      href={googleMapsUrl(next.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="focus-visible:outline-focus-ring text-sm underline underline-offset-4 opacity-85 hover:opacity-100 focus-visible:outline-2"
                    >
                      Vis i kart
                    </a>
                  </span>
                )}
              </div>
            </>
          ) : (
            <p className="font-heading text-h1 font-bold">
              {failed
                ? 'Vi fikk ikke hentet kalenderen akkurat nå. Prøv igjen om litt.'
                : 'Neste spillkveld er ikke lagt inn ennå.'}
            </p>
          )}

          {member ? (
            member.actions
          ) : (
            <>
              <div className="flex flex-wrap gap-3 pt-2">
                {next && (
                  <AddToCalendar
                    event={heroIcs(next, headline)}
                    filename="sbsk-arrangement.ics"
                    label="Legg i kalenderen"
                    size="lg"
                    className="max-sm:w-full"
                  />
                )}
                <Link
                  to="/om-oss"
                  className={buttonClasses({
                    variant: 'tertiary',
                    size: 'lg',
                    className: 'border-2 border-white max-sm:w-full',
                  })}
                >
                  Hva er SBSK?
                </Link>
              </div>
              {(isNight || !next) && (
                <p className="font-body border-orange max-w-[60ch] border-l-4 pl-4 text-base text-white/90">
                  Ingen påmelding og ingen spill å ta med. Bare møt opp, så finner vi et bord til
                  deg.
                </p>
              )}
            </>
          )}
        </div>

        {note ? (
          // «Siste innlegg» beside the next event. One hero, two sections, split
          // by the facts strip's thin, incomplete rule: inset at both ends so it separates
          // without boxing either side. Across the gap on a phone, down it on a wide screen.
          <div className="relative flex flex-col lg:justify-center lg:self-stretch">
            <span
              aria-hidden="true"
              className="absolute -top-5 left-1/4 h-px w-1/2 bg-white/30 lg:top-[12%] lg:bottom-[12%] lg:-left-5 lg:h-auto lg:w-px"
            />
            <div className="flex w-full flex-col gap-5">
              <Eyebrow>Siste innlegg</Eyebrow>
              {note}
            </div>
          </div>
        ) : (
          // The one place a photo of people earns its space: a polaroid, not a full-bleed band.
          <div className="max-w-aside relative mx-auto w-full lg:mx-0 lg:justify-self-end">
            <Polaroid
              caption={
                next?.location
                  ? `Spillkveld på ${next.location.split(',')[0]}`
                  : 'Spillkveld i SBSK'
              }
            >
              <HeroImage image={photo} priority />
            </Polaroid>
            <span
              aria-hidden="true"
              className="font-heading bg-orange text-darkestblue border-darkestblue absolute -top-6 -left-3 flex size-26 -rotate-12 items-center justify-center rounded-full border-2 p-3 text-center text-sm leading-tight font-extrabold sm:-left-8 sm:size-32 sm:text-base"
            >
              {member?.sticker ?? 'Første gang? Bare møt opp!'}
            </span>
            <Meeple
              aria-hidden="true"
              className="text-orange absolute -right-3 -bottom-6 h-20 w-20 rotate-6 drop-shadow-[4px_4px_0_var(--color-darkestblue)]"
            />
          </div>
        )}
      </div>

      {/* What comes after, as a ticker rather than a second hero. */}
      <div className="bg-darkestblue relative border-t border-white/15">
        <div className="max-w-shell font-body mx-auto flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 text-sm sm:px-6">
          {later.length > 0 && (
            <>
              <span className="font-heading text-orange text-xs font-extrabold tracking-[0.16em] uppercase">
                Deretter
              </span>
              <ul className="contents">
                {later.map((event) => {
                  const date = new Date(event.eventStartTime);
                  return (
                    <li key={event._id}>
                      {/* Its own page when it has one, otherwise the event opened on
                          «Alle arrangementer» (`eventLink`). */}
                      <Link
                        to={eventLink(event)}
                        className="focus-visible:outline-focus-ring inline-flex items-center gap-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        <span
                          aria-hidden="true"
                          className={`size-2.5 flex-none outline-1 outline-white/60 ${eventCategory(event.category).chip}`}
                        />
                        <strong className="font-heading whitespace-nowrap">
                          {dayOfMonth(date)}. {monthAbbreviation(date)}
                        </strong>
                        {event.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <span className="ml-auto">
            <TextLink to="/kalender">Hele kalenderen</TextLink>
          </span>
        </div>
      </div>
    </section>
  );
}
