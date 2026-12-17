import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import type { CalendarEventTypes } from '../../sanity/queryHelpers/events';
import type { Profile } from '../../supabase/queryHelpers/getProfile';
import type { EventAttendee } from '../../supabase/queryHelpers/eventParticipants';
import CalendarSection from './CalendarSection';

// The clock the whole suite reasons about. "Upcoming" and "past" are relative to it, so it has
// to be pinned before anything renders.
const NOW = new Date('2026-08-10T12:00:00');

const member = {
  supabase_id: 'member-1',
  name: 'Martin',
  surname: 'Fischer',
  photo_url: '',
} as unknown as Profile;

const auth = {
  isAuthenticated: false,
  user: null as Profile | null,
};

vi.mock('../../hooks/authContext/authContext', () => ({
  useAuth: () => ({
    isAuthenticated: auth.isAuthenticated,
    user: auth.user,
    isAdmin: false,
    token: null,
    login: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
  }),
}));

vi.mock('../../sanity/editors/portableTextComponents', () => ({ components: {} }));

vi.mock('../../sanity/sanityImageUrl', () => ({
  urlFor: () => ({
    width: () => ({ fit: () => ({ url: () => 'https://example.test/image.jpg' }) }),
  }),
}));

const joinEvent = vi.fn().mockResolvedValue(undefined);
const leaveEvent = vi.fn().mockResolvedValue(undefined);
const getEventAttendees = vi.fn().mockResolvedValue({});

vi.mock('../../supabase/queryHelpers/eventParticipants', () => ({
  joinEvent: (...args: unknown[]) => joinEvent(...args),
  leaveEvent: (...args: unknown[]) => leaveEvent(...args),
  getEventAttendees: (...args: unknown[]) => getEventAttendees(...args),
}));

/** The attendees `getEventAttendees` resolves for `next-up` once a test opts in to them. */
const NEXT_UP_PARTICIPANTS: EventAttendee[] = [
  { supabase_id: 'a', name: 'Anne', surname: 'Berg', photo_url: '', hidden: false },
  { supabase_id: 'b', name: 'Kari', surname: 'Lund', photo_url: '', hidden: false },
  { supabase_id: 'c', name: 'Tor', surname: 'Solberg', photo_url: '', hidden: false },
  { supabase_id: null, name: null, surname: null, photo_url: '', hidden: true },
];

const body = [
  {
    _type: 'block',
    _key: 'block-1',
    children: [{ _type: 'span', _key: 'span-1', text: 'Beskrivelse av arrangementet.' }],
  },
] as CalendarEventTypes['content'];

const events: CalendarEventTypes[] = [
  {
    _id: 'past-summer',
    title: 'Sommerspillkveld',
    category: 'spillkveld',
    location: 'Klubbhuset',
    eventStartTime: new Date('2026-07-14T18:00:00'),
    eventEndTime: new Date('2026-07-14T22:00:00'),
    content: body,
  },
  {
    _id: 'next-up',
    title: 'Ukentlig spillkveld',
    category: 'spillkveld',
    location: 'Klubbhuset, Stavanger',
    eventStartTime: new Date('2026-08-12T18:00:00'),
    eventEndTime: new Date('2026-08-12T22:00:00'),
    content: body,
  },
  {
    _id: 'later-august',
    title: 'Spillkveld nummer to',
    category: 'spillkveld',
    eventStartTime: new Date('2026-08-19T18:00:00'),
    eventEndTime: new Date('2026-08-19T22:00:00'),
  },
  {
    _id: 'autumn-cup',
    title: 'Høstturnering',
    category: 'turnering',
    eventSlug: 'hostturnering',
    hasDetailPage: true,
    eventStartTime: new Date('2026-09-20T10:00:00'),
    eventEndTime: new Date('2026-09-20T18:00:00'),
    content: body,
  },
];

const renderSection = (props: Partial<Parameters<typeof CalendarSection>[0]> = {}) =>
  render(
    <MemoryRouter>
      <CalendarSection events={events} {...props} />
    </MemoryRouter>,
  );

/** The card wrapper an event heading sits in, so assertions can scope to one row. */
const card = (title: string) =>
  screen.getByRole('heading', { name: title }).closest('[data-event-id]') as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(NOW);
  auth.isAuthenticated = false;
  auth.user = null;
  joinEvent.mockClear();
  leaveEvent.mockClear();
  getEventAttendees.mockReset().mockResolvedValue({});
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CalendarSection', () => {
  it('highlights the next upcoming event but leaves it closed', () => {
    renderSection();

    expect(screen.getByText('Neste arrangement')).toBeInTheDocument();
    // 10 August → 12 August is two days out.
    expect(screen.getByText('Om 2 dager')).toBeInTheDocument();

    // Featured, not opened (#223): the divider and the countdown carry the emphasis.
    const next = card('Ukentlig spillkveld');
    expect(within(next).getByRole('button', { name: /Vis mer om/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('groups the remaining events under uppercase month dividers', () => {
    renderSection();

    // The featured event is lifted out of its month group, so August holds only the later one.
    expect(screen.getByText('AUGUST 2026')).toBeInTheDocument();
    expect(screen.getByText('SEPTEMBER 2026')).toBeInTheDocument();
  });

  it('hides the month dividers under a title sort, without dropping any event', async () => {
    renderSection();

    await userEvent.click(screen.getByRole('button', { name: /Sorter arrangementer/ }));
    await userEvent.click(screen.getByRole('option', { name: 'Tittel (A–Å)' }));

    expect(screen.queryByText('AUGUST 2026')).not.toBeInTheDocument();
    expect(screen.queryByText('SEPTEMBER 2026')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ukentlig spillkveld' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spillkveld nummer to' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Høstturnering' })).toBeInTheDocument();
  });

  it('shows only upcoming events until the scope is changed', async () => {
    renderSection();
    expect(screen.queryByRole('heading', { name: 'Sommerspillkveld' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Tidligere' }));

    expect(screen.getByRole('heading', { name: 'Sommerspillkveld' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Høstturnering' })).not.toBeInTheDocument();
    // The next-event highlight is a "what's next" reading — it has no place in the archive.
    expect(screen.queryByText('Neste arrangement')).not.toBeInTheDocument();
  });

  it('filters by category', async () => {
    renderSection();

    await userEvent.click(screen.getByRole('button', { name: 'Turnering' }));

    expect(screen.getByRole('heading', { name: 'Høstturnering' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Ukentlig spillkveld' })).not.toBeInTheDocument();
  });

  it('searches across title, location and body copy', async () => {
    renderSection();

    await userEvent.type(screen.getByRole('searchbox'), 'Stavanger');

    expect(screen.getByRole('heading', { name: 'Ukentlig spillkveld' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Høstturnering' })).not.toBeInTheDocument();
  });

  it('offers a way out when nothing matches', async () => {
    renderSection();

    await userEvent.type(screen.getByRole('searchbox'), 'finnes ikke');
    expect(
      screen.getByRole('heading', { name: 'Ingen arrangementer matcher søket' }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Fjern filtre/ }));
    expect(screen.getByRole('heading', { name: 'Ukentlig spillkveld' })).toBeInTheDocument();
  });

  it('keeps attendees and RSVP behind the login', () => {
    renderSection();

    expect(screen.queryByRole('button', { name: /Meld deg på/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Anne Berg' })).not.toBeInTheDocument();
  });

  it('shows the avatar stack and RSVP button to a logged-in member', async () => {
    getEventAttendees.mockResolvedValue({ 'next-up': NEXT_UP_PARTICIPANTS });
    auth.isAuthenticated = true;
    auth.user = member;
    renderSection();

    const next = card('Ukentlig spillkveld');
    expect(await within(next).findByRole('img', { name: 'Anne Berg' })).toBeInTheDocument();
    // Three named attendees shown, and one hidden member counted in the "+1".
    expect(within(next).getByText('+1')).toBeInTheDocument();
    expect(within(next).getByRole('button', { name: /Meld deg på/ })).toHaveTextContent('Bli med');
  });

  it('offers no RSVP on a festival day, whose sign-up lives on the festival page', async () => {
    auth.isAuthenticated = true;
    auth.user = member;
    const festivalDay: CalendarEventTypes = {
      _id: 'bgm:fre',
      title: 'Board Game Masters – Åpningskveld',
      category: 'turnering',
      festivalDay: true,
      detailPath: '/arrangementer/bgm?dag=1',
      eventStartTime: new Date('2026-08-14T17:00:00'),
      eventEndTime: new Date('2026-08-14T23:00:00'),
    };
    renderSection({ events: [...events, festivalDay] });

    const row = card('Board Game Masters – Åpningskveld');
    expect(within(row).queryByRole('button', { name: /Meld deg på/ })).not.toBeInTheDocument();
    expect(getEventAttendees).toHaveBeenCalledWith(expect.not.arrayContaining(['bgm:fre']));
  });

  it('joins an event optimistically', async () => {
    auth.isAuthenticated = true;
    auth.user = member;
    renderSection();

    const next = card('Ukentlig spillkveld');
    await userEvent.click(within(next).getByRole('button', { name: /Meld deg på/ }));

    expect(joinEvent).toHaveBeenCalledWith('next-up', member.supabase_id);
    expect(within(next).getByRole('button', { name: /Meld deg av/ })).toHaveTextContent('Påmeldt!');
  });

  it('rolls the join back and explains itself when the write fails', async () => {
    auth.isAuthenticated = true;
    auth.user = member;
    joinEvent.mockRejectedValueOnce(new Error('nope'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderSection();

    const next = card('Ukentlig spillkveld');
    await userEvent.click(within(next).getByRole('button', { name: /Meld deg på/ }));

    expect(await within(next).findByRole('status')).toHaveTextContent(
      'Kunne ikke melde deg på arrangementet.',
    );
    expect(within(next).getByRole('button', { name: /Meld deg på/ })).toHaveTextContent('Bli med');
  });

  it('narrows to the member’s own events', async () => {
    auth.isAuthenticated = true;
    auth.user = member;
    renderSection();

    await userEvent.click(screen.getByRole('button', { name: /Mine kommende/ }));
    expect(
      screen.getByText('Du er ikke påmeldt noen kommende arrangementer ennå.'),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Fjern filtre/ }));
    const next = card('Ukentlig spillkveld');
    await userEvent.click(within(next).getByRole('button', { name: /Meld deg på/ }));
    await userEvent.click(screen.getByRole('button', { name: /Mine kommende/ }));

    expect(screen.getByRole('heading', { name: 'Ukentlig spillkveld' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Høstturnering' })).not.toBeInTheDocument();
  });

  it('adds an event to a calendar from an icon button without toggling the row', async () => {
    renderSection();
    const row = card('Ukentlig spillkveld');
    await userEvent.click(
      within(row).getByRole('button', { name: 'Legg Ukentlig spillkveld i kalenderen' }),
    );
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual([
      'Apple Kalender',
      'Google Kalender',
      'Outlook',
      'Last ned .ics-fil',
    ]);
    expect(row).toHaveAttribute('data-expanded', 'false');
    // A choice in the portalled menu must not open the row either.
    await userEvent.click(screen.getByRole('menuitem', { name: 'Last ned .ics-fil' }));
    expect(row).toHaveAttribute('data-expanded', 'false');
  });

  it('offers no add-to-calendar on a past event', async () => {
    renderSection();
    await userEvent.click(screen.getByRole('button', { name: 'Tidligere' }));
    expect(screen.getByRole('heading', { name: 'Sommerspillkveld' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Legg Sommerspillkveld i kalenderen' }),
    ).not.toBeInTheDocument();
  });

  it('expands and collapses an event through the chevron', async () => {
    renderSection();

    // Open the featured event first, so the single-panel rule below is actually exercised
    // rather than passing on a list that happened to start with nothing open (#223).
    await userEvent.click(
      within(card('Ukentlig spillkveld')).getByRole('button', { name: /Vis mer/ }),
    );

    const autumn = card('Høstturnering');
    const chevron = within(autumn).getByRole('button', { name: /Vis mer/ });
    expect(chevron).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(chevron);
    expect(within(autumn).getByRole('button', { name: /Skjul/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // Opening one closes the other — the list keeps a single panel open.
    expect(
      within(card('Ukentlig spillkveld')).getByRole('button', { name: /Vis mer/ }),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('links an event with a page of its own out to that page', async () => {
    renderSection();

    // Høstturnering has a slug and hasDetailPage, so its open panel offers the route to the
    // detail page.
    await userEvent.click(within(card('Høstturnering')).getByRole('button', { name: /Vis mer/ }));
    expect(
      within(card('Høstturnering')).getByRole('button', { name: 'Se arrangementet' }),
    ).toBeInTheDocument();
  });

  it('never links out an event with a slug but hasDetailPage not set', () => {
    // A single event with content is auto-expanded as "the next event", so the panel is
    // already open — this only needs to check it never offers the detail-page button.
    renderSection({
      events: [
        {
          _id: 'no-detail-page',
          title: 'Spillkveld uten egen side',
          category: 'spillkveld',
          eventSlug: 'spillkveld-uten-egen-side',
          eventStartTime: new Date('2026-09-05T18:00:00'),
          eventEndTime: new Date('2026-09-05T22:00:00'),
          content: body,
        },
      ],
    });

    expect(
      within(card('Spillkveld uten egen side')).queryByRole('button', {
        name: 'Se arrangementet',
      }),
    ).not.toBeInTheDocument();
  });

  it('gives an event with nothing to open no expand affordance at all', () => {
    renderSection();

    const plain = card('Spillkveld nummer to');
    expect(within(plain).queryByRole('button', { name: /Vis mer/ })).not.toBeInTheDocument();
  });

  it('renders the compact heading instead of the hero in portal mode', () => {
    renderSection({ compact: true });

    expect(screen.getByRole('heading', { level: 2, name: 'Kalender' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('spells out the year on a range that crosses into a new one', () => {
    render(
      <MemoryRouter>
        <CalendarSection
          events={[
            {
              _id: 'new-year',
              title: 'Nyttårsspill',
              category: 'annet',
              eventStartTime: new Date('2026-12-31T20:00:00'),
              eventEndTime: new Date('2027-01-01T02:00:00'),
            },
          ]}
        />
      </MemoryRouter>,
    );

    // Without the year this would read "31. des. – 1. jan.", which looks backwards.
    expect(screen.getByText(/2026.*2027/)).toBeInTheDocument();
  });

  it('falls back to its own empty state when there are no events', () => {
    render(
      <MemoryRouter>
        <CalendarSection events={[]} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Ingen arrangementer' })).toBeInTheDocument();
  });
});
