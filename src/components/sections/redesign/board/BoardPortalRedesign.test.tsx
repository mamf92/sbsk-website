import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { BoardBand } from './BoardBand';
import { BoardOverview } from './BoardOverview';
import { GiveBadgeDialog } from './GiveBadgeDialog';
import type { Member } from '../../../../supabase/queryHelpers/getMember';
import type { Profile } from '../../../../supabase/queryHelpers/getProfile';
import type { AdminEvent } from '../../../../sanity/queryHelpers/admin-events';
import type { ContactMessage } from '../../../../supabase/queryHelpers/contactInbox';

const profile = { name: 'Ingrid', surname: 'Hetland', email: 'i@example.test' } as Profile;
const counts = { active: 40, paid: 30, unpaid: 10, disabled: 2, board: 5 };

const member = (id: string, name: string, status = 'active') =>
  ({ id, name, surname: 'Testesen', email: `${id}@example.test`, status }) as Member;

describe('BoardBand', () => {
  it('shows what is waiting on the board, each number a link into its tab', () => {
    render(
      <MemoryRouter>
        <BoardBand
          profile={profile}
          counts={counts}
          paymentsKnown
          newMessages={2}
          applications={1}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeInTheDocument();
    const stats = screen.getByLabelText('Dette venter på styret');
    expect(within(stats).getByRole('link', { name: /^Ikke betalt \d{4}: 10$/ })).toHaveAttribute(
      'href',
      '/styreportal/medlemmer?betalt=nei',
    );
    expect(within(stats).getByRole('link', { name: 'Nye meldinger: 2' })).toHaveAttribute(
      'href',
      '/styreportal/meldinger',
    );
    expect(screen.getByRole('link', { name: 'Min side' })).toHaveAttribute(
      'href',
      '/medlemsportal',
    );
  });

  it('leaves out the unpaid number when payments could not be read, and shrinks at the door', () => {
    const { rerender } = render(
      <MemoryRouter>
        <BoardBand
          profile={profile}
          counts={counts}
          paymentsKnown={false}
          newMessages={null}
          applications={0}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByText(/Ikke betalt/)).not.toBeInTheDocument();
    expect(screen.getByText('–')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <BoardBand profile={profile} counts={counts} paymentsKnown newMessages={0} compact />
      </MemoryRouter>,
    );
    expect(screen.queryByLabelText('Dette venter på styret')).not.toBeInTheDocument();
    expect(screen.queryByText('Søknader')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Innholdsredigering' })).not.toBeInTheDocument();
  });
});

describe('BoardOverview', () => {
  const event = {
    _id: 'e1',
    _type: 'event',
    title: 'Spillkveld',
    start: '2026-12-14T15:00:00Z',
    end: '2026-12-14T21:30:00Z',
    location: 'Byhaugkafeen',
  } as AdminEvent;
  const signup = {
    memberId: 'm1',
    supabaseId: 's1',
    displayName: 'Kari Berg',
    email: null,
    source: 'rsvp' as const,
    paymentStatus: null,
    createdAt: '2026-12-01T10:00:00Z',
  };

  it('lists who is coming to the first event, and the open messages', () => {
    render(
      <MemoryRouter>
        <BoardOverview
          events={[event]}
          signups={{ e1: [signup] }}
          signupsUnavailable={false}
          members={[]}
          messages={
            [
              {
                id: 'c1',
                name: 'Per Hansen',
                topic: 'membership',
                status: 'new',
                created_at: '2026-12-06T10:00:00Z',
              },
            ] as ContactMessage[]
          }
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: 'Skjul påmeldte' })).toBeInTheDocument();
    expect(screen.getByText('Kari Berg')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Innsjekk for Spillkveld' })).toHaveAttribute(
      'href',
      '/styreportal/innsjekk/e1',
    );
    expect(screen.getByRole('link', { name: /Per Hansen/ })).toHaveAttribute(
      'href',
      '/styreportal/meldinger/c1',
    );
  });

  it('says in one line when nothing is ahead or open', () => {
    render(
      <MemoryRouter>
        <BoardOverview
          events={[]}
          signups={{}}
          signupsUnavailable={false}
          members={[]}
          messages={[]}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Ingen kommende arrangementer/)).toBeInTheDocument();
    expect(screen.getByText('Ingen åpne meldinger.')).toBeInTheDocument();
  });
});

describe('GiveBadgeDialog', () => {
  const members = [member('m1', 'Anna'), member('m2', 'Bo'), member('m3', 'Cato', 'disabled')];

  it('locks members who already have it and gives it to the ticked ones', async () => {
    const loadHolders = vi.fn().mockResolvedValue(['m1']);
    const give = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <GiveBadgeDialog
        slug="teacher"
        members={members}
        onClose={onClose}
        loadHolders={loadHolders}
        give={give}
      />,
    );
    const anna = await screen.findByRole('checkbox', { name: /Anna/ });
    expect(anna).toBeChecked();
    expect(anna).toBeDisabled();
    expect(screen.queryByRole('checkbox', { name: /Cato/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: /Bo/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Gi merket til 1' }));
    expect(give).toHaveBeenCalledWith('m2', ['teacher'], []);
    expect(onClose).toHaveBeenCalled();
  });

  it('names who did not get it when a save fails, and keeps the dialog open', async () => {
    const give = vi.fn().mockRejectedValue(new Error('nope'));
    const onClose = vi.fn();
    render(
      <GiveBadgeDialog
        slug="teacher"
        members={members}
        onClose={onClose}
        loadHolders={() => Promise.resolve([])}
        give={give}
      />,
    );
    await userEvent.click(await screen.findByRole('checkbox', { name: /Bo/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Gi merket til 1' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Bo Testesen');
    expect(onClose).not.toHaveBeenCalled();
  });
});
