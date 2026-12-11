import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import MessagesSection, { type InboxActions } from './MessagesSection';
import type { ContactMessage } from '../../../supabase/queryHelpers/contactInbox';
import type { Member } from '../../../supabase/queryHelpers/getMember';

vi.mock('../../../supabase/client', () => ({ supabase: {} }));

const member = (id: string, name: string, isAdmin = true): Member => ({
  id,
  supabase_id: `user-${id}`,
  email: `${name.toLowerCase()}@example.no`,
  name,
  surname: 'Styret',
  phone: null,
  is_admin: isAdmin,
  status: 'active',
  member_since: '2024-01-01',
  disabled_at: null,
  disabled_reason: null,
  birth_year: null,
  created_at: '2024-01-01T00:00:00Z',
  member_card_token: 'x',
});

const MEMBERS = [member('m1', 'Martin'), member('m2', 'Artur'), member('m3', 'Anna', false)];

const message = (over: Partial<ContactMessage>): ContactMessage => ({
  id: 'c1',
  created_at: '2026-11-30T10:00:00Z',
  name: 'Kari Nordmann',
  email: 'kari@eksempel.no',
  message: 'Hei!\nKan vi låne lokalet?',
  topic: 'partnership',
  locale: 'nb',
  status: 'new',
  assigned_to: null,
  assigned_at: null,
  done_at: null,
  done_by: null,
  ...over,
});

const MESSAGES = [
  message({}),
  message({
    id: 'c2',
    name: 'Ola',
    email: 'ola@example.com',
    message: 'Lost my card',
    topic: 'membership',
    locale: 'en',
    status: 'in_progress',
    assigned_to: 'm1',
    assigned_at: '2026-11-30T11:00:00Z',
  }),
  message({ id: 'c3', name: 'Per', message: 'Takk for sist', status: 'done', topic: 'other' }),
  message({ id: 'c4', name: 'Bot', message: 'cheap pills', status: 'spam', topic: 'other' }),
];

function actions(): InboxActions {
  return {
    take: vi.fn().mockResolvedValue(undefined),
    assign: vi.fn().mockResolvedValue(undefined),
    setStatus: vi.fn().mockResolvedValue(undefined),
    addNote: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined),
  };
}

function renderInbox(selectedId?: string, a = actions()) {
  const element = (
    <MessagesSection
      messages={MESSAGES}
      notes={[
        {
          id: 'n1',
          message_id: 'c2',
          author_id: 'm1',
          body: 'Ringte ham',
          created_at: '2026-11-30T12:00:00Z',
        },
      ]}
      members={MEMBERS}
      meId="m1"
      selectedId={selectedId}
      actions={a}
    />
  );
  const router = createMemoryRouter(
    [
      { path: '/styreportal/meldinger', element },
      { path: '/styreportal/meldinger/:id', element },
    ],
    {
      initialEntries: [
        selectedId ? `/styreportal/meldinger/${selectedId}` : '/styreportal/meldinger',
      ],
    },
  );
  render(<RouterProvider router={router} />);
  return a;
}

const list = () => within(screen.getByRole('region', { name: 'Alle meldinger' }));

describe('MessagesSection', () => {
  it('lists open messages by default, with counts on the filters', () => {
    renderInbox();
    expect(list().getByText('Kari Nordmann')).toBeInTheDocument();
    expect(list().getByText('Ola')).toBeInTheDocument();
    expect(list().queryByText('Per')).not.toBeInTheDocument();
    expect(list().queryByText('Bot')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Åpne (2)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Nye (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vis spam (1)' })).toBeInTheDocument();
  });

  it('filters to mine and to done', async () => {
    const user = userEvent.setup();
    renderInbox();
    await user.click(screen.getByRole('button', { name: 'Mine (1)' }));
    expect(list().getByText('Ola')).toBeInTheDocument();
    expect(list().queryByText('Kari Nordmann')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ferdige (1)' }));
    expect(list().getByText('Per')).toBeInTheDocument();
  });

  it('searches name, email and text in every status but spam', async () => {
    const user = userEvent.setup();
    renderInbox();
    await user.type(screen.getByRole('searchbox', { name: 'Søk i meldinger' }), 'takk');
    expect(list().getByText('Per')).toBeInTheDocument();
    expect(list().queryByText('Kari Nordmann')).not.toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'pills');
    expect(list().getByText('Ingen treff på «pills».')).toBeInTheDocument();
  });

  it('opens a new message with «Jeg tar den» first, and takes it', async () => {
    const user = userEvent.setup();
    const a = renderInbox('c1');
    const pane = within(screen.getByRole('region', { name: 'Valgt melding' }));
    expect(pane.getByRole('heading', { name: 'Kari Nordmann' })).toBeInTheDocument();
    expect(pane.getByText(/Kan vi låne lokalet\?/)).toBeInTheDocument();
    await user.click(pane.getByRole('button', { name: 'Jeg tar den' }));
    await waitFor(() => expect(a.take).toHaveBeenCalledWith('c1'));
  });

  it('shows who has a message, its notes, and replies with a mailto in the sender language', async () => {
    const user = userEvent.setup();
    const a = renderInbox('c2');
    const pane = within(screen.getByRole('region', { name: 'Valgt melding' }));
    expect(pane.getByText('Du har denne.')).toBeInTheDocument();
    expect(pane.getByText('Ringte ham')).toBeInTheDocument();
    await user.click(pane.getByRole('button', { name: 'Svar på e-post' }));
    const reply = pane.getByRole('link', { name: 'Åpne e-postklient' });
    expect(reply).toHaveFocus();
    expect(reply.getAttribute('href')).toMatch(
      /^mailto:ola@example\.com\?subject=Re%3A%20Medlemskap/,
    );
    expect(pane.getByText('eller')).toBeInTheDocument();
    await user.click(reply);
    await user.click(pane.getByRole('button', { name: 'Ja, merk som ferdig' }));
    await waitFor(() => expect(a.setStatus).toHaveBeenCalledWith('c2', 'done'));
  });

  it('copies the sender address instead of opening a mail program', async () => {
    const user = userEvent.setup();
    renderInbox('c2');
    const pane = within(screen.getByRole('region', { name: 'Valgt melding' }));
    await user.click(pane.getByRole('button', { name: 'Svar på e-post' }));
    await user.click(pane.getByRole('button', { name: 'Kopier e-postadresse' }));
    expect(await navigator.clipboard.readText()).toBe('ola@example.com');
    expect(pane.getByRole('button', { name: 'Kopiert' })).toBeInTheDocument();
    expect(pane.getByRole('button', { name: 'Ja, merk som ferdig' })).toBeInTheDocument();
  });

  it('adds a note', async () => {
    const user = userEvent.setup();
    const a = renderInbox('c1');
    await user.type(screen.getByLabelText('Nytt notat'), 'Venter på Outland');
    await user.click(screen.getByRole('button', { name: 'Lagre notat' }));
    await waitFor(() => expect(a.addNote).toHaveBeenCalledWith('c1', 'Venter på Outland'));
  });

  it('deletes only after confirming', async () => {
    const user = userEvent.setup();
    const a = renderInbox('c3');
    await user.click(screen.getByRole('button', { name: 'Slett meldingen' }));
    expect(a.remove).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Slett' }));
    await waitFor(() => expect(a.remove).toHaveBeenCalledWith('c3'));
    expect(await screen.findByText(/Meldingen er slettet/)).toBeInTheDocument();
  });

  it('says so when the message in the URL is gone', () => {
    renderInbox('missing');
    expect(screen.getByText(/Fant ikke meldingen/)).toBeInTheDocument();
  });
});
