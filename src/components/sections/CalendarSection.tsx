import { useMemo, useState, type ReactNode } from 'react';
import { eventDetailPath } from '../../utils/eventLinks';
import { Link, useNavigate } from 'react-router-dom';
import { PortableText, toPlainText } from '@portabletext/react';
// Aliased: this module already imports React Router's `Link` for in-app navigation.
import { Link as ExternalTextLink, linkClassesInherit } from '../ui/Link';
import { memberPortalEnabled } from '../../utils/featureFlags';
import { Button } from '../ui/Buttons';
import { RsvpButton } from '../ui/RsvpButton';
import { Chip, type ChipCategory } from '../ui/Chip';
import { Input } from '../ui/Input';
import { Segmented } from '../ui/Segmented';
import { Dropdown } from '../ui/Dropdown';
import { Divider } from '../ui/Divider';
import EmptyState from '../ui/EmptyState';
import { AvatarStack } from '../ui/AvatarStack';
import { AddToCalendar } from '../ui/AddToCalendar';
import { calendarEventIcs } from '../../utils/eventIcs';
import { siteUrl } from '../../utils/siteUrl';
import { groupByMonth } from '../../utils/groupByMonth';
import { urlFor } from '../../sanity/sanityImageUrl';
import calendarDefaultImage from '../../assets/images/calendar-default.webp';
import ExpandIcon from '../../assets/icons/arrows/expand.svg?react';
import ArrowRight from '../../assets/icons/arrows/arrowright.svg?react';
import type { CalendarEventTypes } from '../../sanity/queryHelpers/events';
import type { CalendarHeroTypes } from '../../sanity/queryHelpers/calendar-hero';
import { components } from '../../sanity/editors/portableTextComponents';
import {
  dayOfMonth,
  monthAbbreviation,
  osloDaysBetween,
  shortTimeText,
  timeRange,
  weekdayAbbreviation,
} from '../../utils/eventDateFormat';
import { isInternalLink, internalLinkPath } from '../../utils/internalLinks';
import { openExternal, safeExternalUrl } from '../../utils/safeUrl';
import { toAvatarPeople, useRsvp } from '../../hooks/useRsvp';

interface CalendarSectionProps {
  calendarHero?: CalendarHeroTypes;
  /** The fetch failed, as opposed to succeeding with nothing in it. See `calendarLoader`. */
  failed?: boolean;
  events: CalendarEventTypes[];
  /** Portal mode: a plain heading instead of the full navy hero band. */
  compact?: boolean;
}

const FALLBACK_CALENDAR = {
  title: 'Kalender',
  subtitle:
    'Her vil du finne oversikt over alle våre arrangementer fra ukentlige spillkvelder, til turneringer og andre events. ',
  imageUrl: calendarDefaultImage,
};

// How many events past the featured one to render before "Last inn flere".
const PAGE_SIZE = 10;

type Category = CalendarEventTypes['category'];

// Category theming: spillkveld = blue, turnering = orange, annet = dark orange. `accent` is the
// shade-different companion fill, used by both the date block and the open panel.
//
// These are spelled out as whole class strings on purpose. Tailwind scans source text, so an
// assembled `bg-${category}` never reaches the stylesheet — which is exactly why the previous
// version of this file rendered its cards unstyled.
//
// `surfaceTone` is the `surface-*` utility matching the `surface` fill, kept separate because
// `surface` lands on the card root — the element that carries `lift-card` — and a `surface-*`
// there would repoint the card's own shadow onto the page instead of its children's onto the
// card. It goes on the header row inside, which is what the RSVP button actually casts onto.
// `accent` only ever fills non-lifting elements, so it carries its tone inline.
//
// `surfaceButtonVariant`/`accentButtonVariant` name which `Button` variant survives on top of
// that fill. `primary` is `bg-orange`, which is pixel-identical to `turnering`'s surface and to
// `annet`'s accent — a button in that spot vanishes into its own card. Same collision
// `PostsSection`'s `linkVariants` guards against for the news feed's orange-family panels.
const CATEGORY_STYLES = {
  // `bg-darkblue`, not `bg-category-spillkveld`. #88 repointed that token at orange so the
  // news feed's spillkveld chip would match its cards, which are orange there. The calendar
  // codes spillkveld navy (Calendar.jsx, and #87 spells it out) precisely so it reads apart
  // from turnering at a glance — on the news feed the two are aliases of one orange, which
  // is fine for a topic label and not fine for a list you scan for what kind of night it is.
  spillkveld: {
    surface: 'bg-darkblue text-white',
    surfaceTone: 'surface-dark',
    accent: 'bg-darkestblue surface-dark text-white',
    surfaceButtonVariant: 'primary',
    accentButtonVariant: 'primary',
  },
  turnering: {
    surface: 'bg-category-turnering text-darkestblue',
    surfaceTone: 'surface-light',
    accent: 'bg-darkorange surface-light text-darkestblue',
    surfaceButtonVariant: 'tertiary',
    accentButtonVariant: 'primary',
  },
  annet: {
    surface: 'bg-category-annet text-darkestblue',
    surfaceTone: 'surface-light',
    accent: 'bg-orange surface-light text-darkestblue',
    surfaceButtonVariant: 'primary',
    accentButtonVariant: 'tertiary',
  },
} as const;

const categoryStyles = (category: Category) =>
  CATEGORY_STYLES[category] ?? CATEGORY_STYLES.spillkveld;

// `spillkveld` uses the `spillkveldKalender` chip, not the plain `spillkveld` one: the
// calendar's own spillkveld cards stay navy (`CATEGORY_STYLES` above) rather than following
// `--color-category-spillkveld`, which was repointed to orange for the posts feed (#88). The
// chip has to match its own page's cards, not the other page's (#203).
const CATEGORY_FILTERS: { value: 'all' | Category; label: string; chip: ChipCategory }[] = [
  { value: 'all', label: 'Alle', chip: 'neutral' },
  { value: 'spillkveld', label: 'Spillkveld', chip: 'spillkveldKalender' },
  { value: 'turnering', label: 'Turnering', chip: 'turnering' },
  { value: 'annet', label: 'Annet', chip: 'annet' },
];

type Scope = 'upcoming' | 'past' | 'all';

const SCOPE_OPTIONS: { value: Scope; label: string }[] = [
  { value: 'upcoming', label: 'Kommende' },
  { value: 'past', label: 'Tidligere' },
  { value: 'all', label: 'Alle' },
];

type Sort = 'date-asc' | 'date-desc' | 'title-asc';

const SORT_OPTIONS: { value: Sort; label: string }[] = [
  { value: 'date-asc', label: 'Dato (først → sist)' },
  { value: 'date-desc', label: 'Dato (sist → først)' },
  { value: 'title-asc', label: 'Tittel (A–Å)' },
];

/* -------------------------------------------------------------------------- */
/* Formatting                                                                  */
/* -------------------------------------------------------------------------- */

function countdown(start: Date, now: Date): string {
  const days = osloDaysBetween(now, start);
  if (days === 0) return 'I dag';
  if (days === 1) return 'I morgen';
  if (days > 0) return `Om ${days} dager`;
  return `${-days} dager siden`;
}

/* -------------------------------------------------------------------------- */
/* Section                                                                     */
/* -------------------------------------------------------------------------- */

export default function CalendarSection({
  calendarHero,
  events,
  compact,
  failed = false,
}: CalendarSectionProps) {
  return (
    <div className="flex flex-col items-center gap-2 py-6">
      {compact ? (
        <CompactHeading {...(calendarHero ?? {})} />
      ) : calendarHero ? (
        <CalendarHero {...calendarHero} />
      ) : (
        <CalendarHero />
      )}
      <EventList events={events} failed={failed} />
    </div>
  );
}

/** Portal mode — no image, and an h2 because the portal page owns the h1. */
function CompactHeading({ title, subtitle }: CalendarHeroTypes = {}) {
  return (
    <div className="max-w-content content-gutter:px-0 flex w-full flex-col gap-2 px-3">
      <h2 className="font-heading text-h2 text-darkestblue tracking-heading font-bold dark:text-white">
        {title || FALLBACK_CALENDAR.title}
      </h2>
      <p className="font-body text-darkestblue dark:text-white">
        {subtitle || FALLBACK_CALENDAR.subtitle}
      </p>
    </div>
  );
}

/**
 * The hero photo is decoration; the event list is what the page is for. Left to itself the
 * image took whatever height its own aspect ratio implied at the container's width, so a
 * 1024x600 screen got a viewport of photo and nothing else — the title band and the list both
 * sat below the fold, which reads as a finished page and stops people scrolling (#252).
 *
 * Two constraints, because either alone still breaks. `aspect-2/1` stops the editor's upload
 * from deciding the height — a 4:3 photo would otherwise draw ~750px tall at 1024 wide — and
 * it reserves the box before the image lands, so there is no layout shift. `max-h-[40svh]`
 * then keeps the hero off a short screen's fold: at 600px tall it clamps the image to 240px,
 * leaving the navy band and the top of the list visible. `svh` rather than `vh` so a mobile
 * toolbar cannot overflow it. Below ~820px wide the aspect ratio is the binding constraint,
 * which is the height the hero already had there — this only changes wide or short viewports.
 */
const HERO_WIDTHS = [400, 800, 1024] as const;

/**
 * Asking the CDN for the display aspect rather than width alone is what makes the hotspot
 * mean anything: `fit('crop')` only has a shape to crop to once both dimensions are given.
 * Matching 2:1 here and in the CSS box also keeps `object-cover` from cropping a second time
 * on top of Sanity's crop.
 */
function heroCrop(image: NonNullable<CalendarHeroTypes['image']>, width: number) {
  return urlFor(image)
    .width(width)
    .height(Math.round(width / 2))
    .fit('crop')
    .auto('format')
    .url();
}

function CalendarHero({
  title,
  subtitle,
  image,
  imageSourceName,
  imageSourceUrl,
}: CalendarHeroTypes = {}) {
  const resolvedTitle = title || FALLBACK_CALENDAR.title;
  const resolvedSubtitle = subtitle || FALLBACK_CALENDAR.subtitle;
  // The default image is the club's own (docs/IMAGE_DESIGN_LANGUAGE.md), so it carries no
  // credit; only a credit an editor entered for their own image is shown.
  const resolvedImageSource = imageSourceName;
  const resolvedImageSourceUrl = safeExternalUrl(imageSourceUrl);
  return (
    <div className="max-w-content content-gutter:px-0 flex w-full flex-col px-3">
      <div className="relative aspect-2/1 max-h-[40svh]">
        {image ? (
          <img
            src={heroCrop(image, 1440)}
            srcSet={HERO_WIDTHS.map((width) => `${heroCrop(image, width)} ${width}w`).join(', ')}
            sizes="(max-width: 400px) 400px, (max-width: 800px) 800px, 1024px"
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={FALLBACK_CALENDAR.imageUrl}
            width={1600}
            height={800}
            alt=""
            className="h-full w-full object-cover"
          />
        )}
        {resolvedImageSource && resolvedImageSourceUrl && (
          <div className="absolute right-4 bottom-2 flex flex-col">
            <ExternalTextLink
              href={resolvedImageSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="inherit"
              className="bg-darkestblue/50 text-xs text-white underline sm:text-sm"
            >
              {resolvedImageSource}
            </ExternalTextLink>
          </div>
        )}
      </div>
      <div className="bg-darkblue surface-dark flex flex-col items-start gap-2 p-4 text-white sm:p-6">
        <h1 className="font-heading text-h1 tracking-heading font-bold">{resolvedTitle}</h1>
        <p className="font-body">{resolvedSubtitle}</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* List                                                                        */
/* -------------------------------------------------------------------------- */

function EventList({ events, failed }: { events: CalendarEventTypes[]; failed?: boolean }) {
  const rsvp = useRsvp(events);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [scope, setScope] = useState<Scope>('upcoming');
  const [sort, setSort] = useState<Sort>('date-asc');
  const [onlyMine, setOnlyMine] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // One instant for the whole list, so the scope split, the next-event pick and the countdown
  // can never disagree with each other mid-render.
  const now = useMemo(() => new Date(), []);

  const nextEventId = useMemo(() => {
    const upcoming = events
      .filter((event) => new Date(event.eventEndTime) >= now)
      .sort((a, b) => new Date(a.eventStartTime).getTime() - new Date(b.eventStartTime).getTime());
    return upcoming.length ? upcoming[0]._id : null;
  }, [events, now]);

  // Closed on load, the featured event included (#223) — `nextEventId` still lifts it out of
  // its month group and drives the countdown, it just no longer opens itself.
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = events
    .filter((event) => category === 'all' || event.category === category)
    .filter((event) => {
      if (scope === 'all') return true;
      const ended = new Date(event.eventEndTime) < now;
      return scope === 'past' ? ended : !ended;
    })
    .filter((event) => !onlyMine || !rsvp.loggedIn || rsvp.isAttending(event._id))
    .filter((event) => {
      if (!query) return true;
      const haystack = [event.title, event.location ?? '', toPlainText(event.content ?? [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query.toLowerCase());
    });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'title-asc') {
      return a.title.localeCompare(b.title, ['no', 'sv', 'da'], { sensitivity: 'base' });
    }
    const aTime = new Date(a.eventStartTime).getTime();
    const bTime = new Date(b.eventStartTime).getTime();
    return sort === 'date-desc' ? bTime - aTime : aTime - bTime;
  });

  // The highlight only makes sense on an unfiltered, chronological "what's next" reading.
  const showsNext = scope === 'upcoming' && sort === 'date-asc' && !query && !onlyMine;
  const nextEvent = showsNext ? sorted.find((event) => event._id === nextEventId) : undefined;
  const rest = nextEvent ? sorted.filter((event) => event._id !== nextEvent._id) : sorted;
  const visible = rest.slice(0, visibleCount);

  // Dividers only read as month sections on a date-sorted list — grouping a title-sorted one
  // the same way would print the same month's divider again every time the alphabetical order
  // revisits it (see `groupByMonth`'s own comment), so title sort renders `visible` flat.
  const groups =
    sort === 'title-asc' ? [] : groupByMonth(visible, (event) => new Date(event.eventStartTime));

  function clearFilters() {
    setQuery('');
    setCategory('all');
    setScope('upcoming');
    setSort('date-asc');
    setOnlyMine(false);
    setVisibleCount(PAGE_SIZE);
  }

  if (events.length === 0) {
    return (
      <div className="max-w-content text-darkestblue content-gutter:px-0 mx-auto w-full px-2 dark:text-white">
        {/* An unreachable backend must not be reported as an empty programme — see PostsSection. */}
        {failed ? (
          <EmptyState
            title="Kunne ikke laste arrangementer"
            body="Vi fikk ikke kontakt med innholdstjenesten. Prøv å laste siden på nytt om et øyeblikk."
          />
        ) : (
          <EmptyState
            title="Ingen arrangementer"
            body="Det ser ikke ut til å være noen kommende arrangementer for øyeblikket. Vennligst sjekk igjen senere."
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-content content-gutter:px-0 flex w-full flex-col gap-4 px-2">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {/* One line for the whole list rather than a button on every card. Only once member
            sign-up is open: until then there is nobody a sign-in would help. */}
        {memberPortalEnabled && rsvp.authResolved && !rsvp.loggedIn && (
          <Link
            to={`/login?neste=${encodeURIComponent('/kalender')}`}
            className={`${linkClassesInherit} text-darkestblue mr-auto underline dark:text-white`}
          >
            Logg inn for å melde deg på
          </Link>
        )}
        <Segmented
          label="Vis arrangementer"
          options={SCOPE_OPTIONS}
          value={scope}
          onChange={(value) => {
            setScope(value);
            setVisibleCount(PAGE_SIZE);
          }}
        />
      </div>

      <Input
        type="search"
        icon="search"
        aria-label="Søk etter arrangementer"
        placeholder="Søk etter arrangementer…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setVisibleCount(PAGE_SIZE);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_FILTERS.map((filter) => (
            <Chip
              key={filter.value}
              category={filter.chip}
              active={category === filter.value}
              onClick={() => {
                setCategory(filter.value);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              {filter.label}
            </Chip>
          ))}
          {rsvp.loggedIn && (
            <Chip
              className="normal-case"
              active={onlyMine}
              onClick={() => {
                setOnlyMine((value) => !value);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              ★ Mine kommende
            </Chip>
          )}
        </div>

        <Dropdown
          label="Sorter arrangementer"
          options={SORT_OPTIONS}
          value={sort}
          onChange={setSort}
        />
      </div>

      {nextEvent && (
        <div className="flex flex-col gap-3">
          <Divider>
            <span>Neste arrangement</span>
            <span>{countdown(new Date(nextEvent.eventStartTime), now)}</span>
          </Divider>
          <EventRow
            event={nextEvent}
            rsvp={rsvp}
            expanded={expandedId === nextEvent._id}
            onToggle={() => setExpandedId(expandedId === nextEvent._id ? null : nextEvent._id)}
          />
        </div>
      )}

      {sort === 'title-asc'
        ? visible.map((event) => (
            <EventRow
              key={event._id}
              event={event}
              rsvp={rsvp}
              expanded={expandedId === event._id}
              onToggle={() => setExpandedId(expandedId === event._id ? null : event._id)}
            />
          ))
        : groups.map((group) => (
            <div key={group.key} className="flex flex-col gap-3">
              <Divider>
                <span>{group.label}</span>
              </Divider>
              {group.items.map((event) => (
                <EventRow
                  key={event._id}
                  event={event}
                  rsvp={rsvp}
                  expanded={expandedId === event._id}
                  onToggle={() => setExpandedId(expandedId === event._id ? null : event._id)}
                />
              ))}
            </div>
          ))}

      {sorted.length === 0 && (
        <EmptyState
          variant="inline"
          className="text-darkestblue dark:text-white"
          title={
            onlyMine && rsvp.loggedIn ? 'Ingen påmeldinger' : 'Ingen arrangementer matcher søket'
          }
          body={
            onlyMine && rsvp.loggedIn
              ? 'Du er ikke påmeldt noen kommende arrangementer ennå.'
              : 'Prøv et annet søk, eller fjern filtrene for å se alt.'
          }
          action={
            <Button variant="primary" size="lg" icon="backspace" onClick={clearFilters}>
              Fjern filtre
            </Button>
          }
        />
      )}

      {visibleCount < rest.length && (
        <div className="flex justify-center">
          <Button
            variant="primary"
            size="lg"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          >
            Last inn flere
          </Button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Row                                                                         */
/* -------------------------------------------------------------------------- */

/** Wraps each match of `query` in a `<mark>`, case-insensitively. */
function Highlighted({ text, query }: { text: string; query?: string }) {
  const q = query?.trim().toLowerCase();
  if (!q) return <>{text}</>;
  const parts: ReactNode[] = [];
  let from = 0;
  let at = text.toLowerCase().indexOf(q);
  while (at >= 0) {
    parts.push(text.slice(from, at));
    parts.push(
      <mark key={at} className="bg-orange text-darkestblue">
        {text.slice(at, at + q.length)}
      </mark>,
    );
    from = at + q.length;
    at = text.toLowerCase().indexOf(q, from);
  }
  parts.push(text.slice(from));
  return <>{parts}</>;
}

const AGENDA_LABEL: Record<Category, string> = {
  spillkveld: 'Spillkveld',
  turnering: 'Turnering',
  annet: 'Annet',
};

/**
 * One event in a calendar list: the date block, time and place, title, the member's sign-up,
 * and a panel that opens with the description, image and links.
 *
 * `variant="agenda"` is the tighter row of the new «Alle arrangementer» page (behind
 * `redesignEnabled`): a white row where only the date block carries the category colour, a small
 * category label, the search term highlighted, and past events greyed with «Har vært».
 */
export function EventRow({
  event,
  rsvp,
  expanded,
  onToggle,
  variant = 'card',
  highlight,
  past = false,
}: {
  event: CalendarEventTypes;
  rsvp: ReturnType<typeof useRsvp>;
  expanded: boolean;
  onToggle: () => void;
  variant?: 'card' | 'agenda';
  highlight?: string;
  past?: boolean;
}) {
  const agenda = variant === 'agenda';
  const navigate = useNavigate();
  const styles = categoryStyles(event.category);
  const start = new Date(event.eventStartTime);
  const end = new Date(event.eventEndTime);

  // Whether the event has a page of its own is a content decision (`hasDetailPage` in Sanity),
  // never inferred from category, size, or whether there happens to be inline content.
  const detailPath = eventDetailPath(event);
  // The chevron is now driven by whether there is anything to open, not by the category —
  // a turnering with a description expands like any other event, and reaches its own page
  // through the "Se arrangementet" button in the panel.
  // Only links that will actually render a button count: an unsafe CMS URL is dropped below.
  const links = (event.links ?? []).filter(
    (link) =>
      typeof link?.url === 'string' && (isInternalLink(link.url) || !!safeExternalUrl(link.url)),
  );
  const expandable = !!event.content?.length || !!event.image || links.length > 0;
  // Nothing to open, but a page of its own: link straight out instead of expanding.
  const linksOut = !expandable && !!detailPath;

  const attendees = rsvp.attendeesOf(event._id);
  const attending = rsvp.isAttending(event._id);
  const error = rsvp.errors[event._id];
  const panelId = `event-panel-${event._id}`;
  // Past events are not worth putting in a calendar.
  const canAdd = !past && end.getTime() >= Date.now();
  const hasTrailing = expandable || linksOut || canAdd;

  return (
    <div
      data-event-id={event._id}
      data-expanded={expanded}
      className={[
        'w-full border border-black dark:border-white',
        agenda ? 'dark:bg-darkestblue text-darkestblue bg-white dark:text-white' : styles.surface,
        agenda && past ? 'opacity-75' : '',
        expandable || linksOut ? 'lift-card' : '',
      ].join(' ')}
    >
      <div
        onClick={
          expandable ? onToggle : linksOut && detailPath ? () => navigate(detailPath) : undefined
        }
        className={[
          agenda ? 'flex min-h-20 items-stretch' : 'flex min-h-27 items-stretch',
          agenda ? '' : styles.surfaceTone,
          expandable || linksOut ? 'cursor-pointer select-none' : '',
        ].join(' ')}
      >
        {agenda ? (
          <div
            className={[
              'flex w-16 flex-none flex-col items-center justify-center py-2 sm:w-20',
              past
                ? 'bg-gray-300 text-gray-800 dark:bg-white/15 dark:text-white'
                : `${styles.surface} ${styles.surfaceTone}`,
            ].join(' ')}
          >
            <span className="font-heading text-xs font-extrabold tracking-[0.16em] uppercase">
              {weekdayAbbreviation(start)}
            </span>
            <span className="font-heading text-4xl leading-none font-extrabold">
              {dayOfMonth(start)}
            </span>
            <span className="font-heading text-xs font-bold tracking-[0.16em] uppercase">
              {monthAbbreviation(start)}
            </span>
          </div>
        ) : (
          /* Full-bleed date block — the number runs to the edges of its column. */
          <div
            className={[
              'flex w-20 flex-none flex-col items-center justify-center p-1 sm:w-25',
              styles.accent,
            ].join(' ')}
          >
            <span className="font-heading sm:text-daymark text-5xl leading-[0.78] font-extrabold">
              {dayOfMonth(start)}
            </span>
            <span className="font-heading text-base font-bold tracking-[0.18em] uppercase">
              {monthAbbreviation(start)}
            </span>
          </div>
        )}

        <div
          className={`relative flex flex-1 flex-wrap items-center ${
            canAdd ? 'pr-24 sm:pr-4' : 'pr-12'
          } sm:flex-nowrap ${agenda ? 'gap-3 p-3 sm:gap-4 sm:px-4' : 'gap-4 p-4 sm:gap-5'}`}
        >
          {agenda ? (
            <div className="flex min-w-0 flex-[1_1_100%] flex-col gap-0.5 sm:flex-1">
              <span className="text-darkestorange dark:text-orange text-xs font-bold tracking-[0.06em] uppercase">
                {past ? 'Har vært · ' : ''}
                {event.festivalDay ? 'Festival' : AGENDA_LABEL[event.category]}
              </span>
              <h3 className="font-heading text-base leading-snug font-bold sm:text-lg">
                <Highlighted text={event.title} query={highlight} />
              </h3>
              <span className="font-body text-sm opacity-85">
                {shortTimeText(start, end, event.allDay)}
                {event.location ? ' · ' : ''}
                {event.location && <Highlighted text={event.location} query={highlight} />}
              </span>
            </div>
          ) : (
            <div className="flex min-w-0 flex-[1_1_100%] flex-col gap-1 sm:flex-1">
              <span className="font-body text-xs opacity-85">
                {event.allDay ? weekdayAbbreviation(start) : timeRange(start, end)}
                {event.location ? ` · ${event.location}` : ''}
              </span>
              <h3 className="font-heading text-h3 font-bold">{event.title}</h3>
            </div>
          )}

          {/* Members-only. Kept as one block so avatars and the RSVP wrap together. */}
          {rsvp.loggedIn && !event.festivalDay && !past && (
            <div
              className="flex flex-[1_1_100%] flex-wrap items-center gap-3 sm:flex-none"
              onClick={(clickEvent) => clickEvent.stopPropagation()}
            >
              {attendees.length > 0 && (
                <AvatarStack
                  people={toAvatarPeople(attendees)}
                  hiddenCount={attendees.filter((a) => a.hidden).length}
                  max={3}
                  size="sm"
                />
              )}
              <RsvpButton
                attending={attending}
                joinLabel="Bli med"
                attendingLabel="Påmeldt!"
                leaveLabel="Meld av"
                joinVariant={agenda ? 'primary' : styles.surfaceButtonVariant}
                disabled={rsvp.pending[event._id]}
                ariaLabel={attending ? `Meld deg av ${event.title}` : `Meld deg på ${event.title}`}
                onClick={() => rsvp.toggle(event._id)}
              />
            </div>
          )}

          {/* Absolute so it never claims a row of its own once the actions wrap. */}
          {hasTrailing && (
            <div className="absolute top-3 right-2 flex items-center gap-1 sm:static">
              {canAdd && (
                // The whole row toggles on click, and React bubbles the portalled menu's clicks
                // through here too, so stop them at this wrapper.
                <span onClick={(clickEvent) => clickEvent.stopPropagation()}>
                  <AddToCalendar
                    iconOnly
                    event={calendarEventIcs(event, siteUrl())}
                    filename={`${event.title}.ics`}
                    label="Legg i kalenderen"
                    ariaLabel={`Legg ${event.title} i kalenderen`}
                    size="sm"
                  />
                </span>
              )}
              {expandable && (
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  aria-label={expanded ? `Skjul ${event.title}` : `Vis mer om ${event.title}`}
                  onClick={(clickEvent) => {
                    clickEvent.stopPropagation();
                    onToggle();
                  }}
                  className="focus-visible:outline-focus-ring flex h-7 w-7 cursor-pointer items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <ExpandIcon
                    className={[
                      'h-5 w-5 fill-current transition-transform duration-(--duration-base) ease-out',
                      'motion-reduce:transition-none',
                      expanded ? 'rotate-180' : 'rotate-0',
                    ].join(' ')}
                  />
                </button>
              )}

              {linksOut && detailPath && (
                <Link
                  to={detailPath}
                  aria-label={`Les mer om ${event.title}`}
                  className="focus-visible:outline-focus-ring flex h-7 w-7 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <ArrowRight className="h-5 w-5 fill-current" />
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <p
          role="status"
          className="bg-darkestorange font-body border-t border-black p-2 text-center text-sm font-bold text-white dark:border-white"
        >
          {error}
        </p>
      )}

      {expandable && (
        // `grid-template-rows: 0fr → 1fr` and `inert`, the same panel `Card` opens — see its
        // comment for why this beats a max-height. Before this the two card stacks looked
        // identical and behaved differently: a news card eased open, a calendar card blinked.
        // `inert` rather than `hidden`: 0fr leaves the panel's links in the tab order, which is
        // exactly the trap `hidden` was covering for.
        <div
          id={panelId}
          inert={!expanded}
          className={[
            'grid transition-[grid-template-rows] duration-(--duration-slow) ease-out',
            'motion-reduce:transition-none',
            expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          ].join(' ')}
        >
          <div className="overflow-hidden">
            <div
              className={[
                'flex flex-col gap-4 border-t border-black p-4 sm:p-6 dark:border-white',
                styles.accent,
              ].join(' ')}
            >
              {/* Same rich-text rhythm the news cards use — `.sbsk-rt` (src/index.css) owns the
                spacing *between* blocks; the Portable Text components own the type scale. */}
              {event.content && (
                <div className="sbsk-rt">
                  <PortableText value={event.content} components={components} />
                </div>
              )}

              {event.image && (
                <img
                  src={urlFor(event.image).width(1440).fit('crop').auto('format').url()}
                  srcSet={[
                    `${urlFor(event.image).width(400).fit('crop').auto('format').url()} 400w`,
                    `${urlFor(event.image).width(800).fit('crop').auto('format').url()} 800w`,
                    `${urlFor(event.image).width(1024).fit('crop').auto('format').url()} 1024w`,
                  ].join(', ')}
                  sizes="(max-width: 400px) 400px, (max-width: 800px) 800px, 1024px"
                  // `hidden` used to keep this out of the network entirely; a clipped 0fr row
                  // does not, so the deferral has to be explicit now. Same pair `SanityImage`
                  // sets for the images inside a news card's panel, which has always opened
                  // this way.
                  loading="lazy"
                  decoding="async"
                  alt=""
                  className="h-84 w-full border border-black object-cover lg:h-100 dark:border-white"
                />
              )}

              {(links.length > 0 || detailPath) && (
                <div className="flex flex-row flex-wrap gap-2">
                  {detailPath && (
                    <Button
                      variant={styles.accentButtonVariant}
                      size="sm"
                      icon="right"
                      onClick={() => navigate(detailPath)}
                    >
                      Se arrangementet
                    </Button>
                  )}
                  {links.map((link, index) => {
                    const isInternal = isInternalLink(link.url);
                    return (
                      <Button
                        key={index}
                        variant={styles.accentButtonVariant}
                        size="sm"
                        icon="right"
                        onClick={() =>
                          isInternal ? navigate(internalLinkPath(link.url)) : openExternal(link.url)
                        }
                      >
                        {link.label}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
