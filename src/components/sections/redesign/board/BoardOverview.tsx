import { InstallAppCard } from '../../InstallAppCard';
import { BOARD_INSTALL_COPY } from '../../../../content/installCopy';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../../ui/Alert';
import { AvatarStack } from '../../../ui/AvatarStack';
import { Button } from '../../../ui/Buttons';
import { buttonClasses } from '../../../ui/buttonClasses';
import { DateStamp } from '../../../ui/DateStamp';
import { Dialog } from '../../../ui/Dialog';
import { linkClassesInherit } from '../../../ui/Link';
import { MedalButton } from '../../../ui/MedalButton';
import { SectionHeading } from '../../../ui/SectionHeading';
import { TextLink } from '../../../ui/TextLink';
import PosterPromptPanel from '../../AdminPortalSection/PosterPromptPanel';
import { GiveBadgeDialog } from './GiveBadgeDialog';
import { badgeArt } from '../../../../content/badgeArt';
import { BADGES, MANUAL_BADGE_SLUGS } from '../../../../content/badges';
import type { AdminEvent } from '../../../../sanity/queryHelpers/admin-events';
import { TOPIC_LABELS, type ContactMessage } from '../../../../supabase/queryHelpers/contactInbox';
import type { AdminSignup } from '../../../../supabase/queryHelpers/getEventSignupsForAdmin';
import type { Member } from '../../../../supabase/queryHelpers/getMember';
import { timeRange } from '../../../../utils/eventDateFormat';
import { inboxDate } from '../../../../utils/inboxDate';

type BoardOverviewProps = {
  events: AdminEvent[];
  signups: Record<string, AdminSignup[]>;
  signupsUnavailable: boolean;
  members: Member[];
  /** Null when the inbox could not be read. */
  messages: ContactMessage[] | null;
};

/**
 * «Oversikt» in the new design (docs/plans/redesign-board-portal.md, decisions 3–5 and the
 * polish pass): who is coming to the next events, with «Lag plakat» as a slim strip under them,
 * on the left; the open messages and «Gi et merke» as two notes on the right, so the columns
 * end close together. The counts of what is waiting are on the band, so they are not repeated here.
 */
export function BoardOverview({
  events,
  signups,
  signupsUnavailable,
  members,
  messages,
}: BoardOverviewProps) {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-6">
        <section aria-labelledby="kommende" className="flex min-w-0 flex-col gap-2">
          <SectionHeading
            id="kommende"
            compact
            title="Kommende arrangementer"
            kicker="Hvem kommer"
            action={<TextLink to="/kalender">Kalenderen</TextLink>}
          />
          {signupsUnavailable && (
            <Alert>Påmeldinger kunne ikke hentes akkurat nå. Prøv å laste siden på nytt.</Alert>
          )}
          {events.length === 0 ? (
            <p className="font-body py-4">
              Ingen kommende arrangementer i kalenderen.{' '}
              <Link to="/studio" className={`${linkClassesInherit} underline`}>
                Legg til et i Innholdsredigering
              </Link>
              .
            </p>
          ) : (
            <ul>
              {events.map((event, index) => (
                <EventRow
                  key={event._id}
                  event={event}
                  signups={signups[event._id] ?? []}
                  defaultOpen={index === 0}
                  signupsUnavailable={signupsUnavailable}
                />
              ))}
            </ul>
          )}
        </section>
        <PosterCard />
      </div>
      <div className="flex min-w-0 flex-col gap-8">
        <MessagesNote messages={messages} />
        <GiveBadgeCard members={members} />
        <InstallAppCard copy={BOARD_INSTALL_COPY} />
      </div>
    </div>
  );
}

function eventDates(event: AdminEvent) {
  // Festivals carry dates without a time.
  const festival = event._type === 'festival';
  return {
    start: new Date(festival ? `${event.start}T12:00:00Z` : event.start),
    end: new Date(festival ? `${event.end}T12:00:00Z` : event.end),
    festival,
  };
}

function EventRow({
  event,
  signups,
  defaultOpen,
  signupsUnavailable,
}: {
  event: AdminEvent;
  signups: AdminSignup[];
  defaultOpen: boolean;
  signupsUnavailable: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const listId = useId();
  const { start, end, festival } = eventDates(event);
  const people = signups.map((s) => ({ name: s.displayName }));
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-black/15 py-4 last:border-b-0 sm:gap-x-5 dark:border-white/15">
      <DateStamp start={start} end={festival ? end : undefined} className="row-span-2 self-start" />
      <div className="font-body flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-heading text-h4 font-bold break-words">{event.title}</h3>
          <span className="text-sm">
            {[festival ? null : timeRange(start, end, 'nb'), event.location]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        {!signupsUnavailable && (
          <div className="flex items-center gap-2">
            {people.length > 0 && <AvatarStack people={people} max={4} size="sm" overlap />}
            <p className="text-sm">
              <span className="font-heading text-h4 font-extrabold">{signups.length}</span> påmeldt
            </p>
          </div>
        )}
      </div>
      <div className="col-start-2 flex flex-wrap gap-2">
        {signups.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            icon="down"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Skjul påmeldte' : 'Vis påmeldte'}
          </Button>
        )}
        <Link
          to={`/styreportal/innsjekk/${encodeURIComponent(event._id)}`}
          aria-label={`Innsjekk for ${event.title}`}
          className={buttonClasses({ variant: 'primary', size: 'sm' })}
        >
          Innsjekk
        </Link>
      </div>
      {open && signups.length > 0 && (
        <ul
          id={listId}
          className="font-body col-span-2 grid gap-x-6 text-sm sm:col-start-2 sm:col-end-3 sm:grid-cols-2"
        >
          {signups.map((s) => (
            <li
              key={s.supabaseId}
              className="flex min-w-0 justify-between gap-2 border-b border-black/10 py-1.5 dark:border-white/10"
            >
              <span className="truncate">{s.displayName}</span>
              {s.email && (
                <span className="truncate text-gray-500 dark:text-white/70">{s.email}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** The cream note both right-hand cards share, so they read as one stack. */
const note =
  'bg-cream text-darkestblue surface-light shadow-3 dark:shadow-accent-2 flex flex-col gap-3 border-2 border-black p-5';

/** The newest open messages, as a note pinned beside the events. The count is on the band. */
function MessagesNote({ messages }: { messages: ContactMessage[] | null }) {
  const open = (messages ?? []).filter((m) => m.status === 'new' || m.status === 'in_progress');
  return (
    <section aria-labelledby="meldinger-note" className={note}>
      <h2 id="meldinger-note" className="font-heading text-h3 font-bold">
        Meldinger
      </h2>
      {messages === null ? (
        <p className="font-body">Meldingene kunne ikke hentes akkurat nå.</p>
      ) : open.length === 0 ? (
        <p className="font-body">Ingen åpne meldinger.</p>
      ) : (
        <ul className="flex flex-col border-t border-black/20">
          {open.slice(0, 3).map((m) => (
            <li key={m.id} className="border-b border-black/20">
              <Link
                to={`/styreportal/meldinger/${m.id}`}
                className="font-body focus-visible:outline-focus-ring flex min-h-11 items-center justify-between gap-3 py-2 hover:underline focus-visible:outline-2"
              >
                <span className="min-w-0 truncate">
                  <span className={m.status === 'new' ? 'font-bold' : ''}>{m.name}</span>
                  <span className="text-darkestblue/70"> · {TOPIC_LABELS[m.topic]}</span>
                </span>
                <span className="text-darkestblue/70 flex-none text-xs">
                  {inboxDate(m.created_at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <TextLink to="/styreportal/meldinger">Åpne innboksen</TextLink>
    </section>
  );
}

/** The badges no rule can see, as medals; one opens «Gi et merke» for it. */
function GiveBadgeCard({ members }: { members: Member[] }) {
  const [slug, setSlug] = useState<string | null>(null);
  return (
    <section aria-labelledby="gi-merke" className={note}>
      <h2 id="gi-merke" className="font-heading text-h3 font-bold">
        Gi et merke
      </h2>
      <p className="font-body text-darkestblue/80 text-sm">
        Merkene for innsjekk kommer av seg selv. Disse deler styret ut. Velg et merke, så krysser du
        av hvem som skal få det.
      </p>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-4 border-t border-black/20 pt-4">
        {MANUAL_BADGE_SLUGS.map((badge) => (
          <li key={badge}>
            <MedalButton
              art={badgeArt(badge)}
              name={BADGES[badge].name.nb}
              onClick={() => setSlug(badge)}
            />
          </li>
        ))}
      </ul>
      {slug && <GiveBadgeDialog slug={slug} members={members} onClose={() => setSlug(null)} />}
    </section>
  );
}

/**
 * The poster prompt, behind a button: a once-a-month tool, so a slim strip under the events
 * rather than a card that sets the height of a column.
 */
function PosterCard() {
  const [open, setOpen] = useState(false);
  return (
    <section
      aria-labelledby="lag-plakat"
      className="bg-darkblue surface-dark dot-pattern flex flex-col items-start gap-3 border-2 border-black px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id="lag-plakat" className="font-heading text-h4 font-bold">
          Lag plakat
        </h2>
        <p className="font-body text-sm text-white/85">
          Fyll inn tittel, dato og sted, så får du en ferdig prompt i klubbens bildestil.
        </p>
      </div>
      <Button variant="primary" size="sm" className="flex-none" onClick={() => setOpen(true)}>
        Lag plakat-prompt
      </Button>
      {open && (
        <Dialog title="Plakat-prompt" onClose={() => setOpen(false)}>
          <PosterPromptPanel bare />
        </Dialog>
      )}
    </section>
  );
}
