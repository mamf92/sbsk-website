import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ContactPageRedesign from './ContactPageRedesign';
import { ContactRateLimitedError } from '../../../supabase/queryHelpers/createContactMessage';
import { setLocale } from '../../../utils/locale';

vi.mock('../../../supabase/client', () => ({ supabase: {} }));

function renderPage(send = vi.fn().mockResolvedValue(undefined), formEnabled = true) {
  render(
    <MemoryRouter>
      <ContactPageRedesign send={send} formEnabled={formEnabled} />
    </MemoryRouter>,
  );
  return send;
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Navn'), 'Kari Nordmann');
  await user.type(screen.getByLabelText('E-post'), 'kari@eksempel.no');
  await user.type(screen.getByLabelText('Melding'), 'Hei! Kan vi låne lokalet?');
}

afterEach(() => setLocale('nb'));

describe('ContactPageRedesign', () => {
  it('answers common questions before the form, with links', () => {
    renderPage();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Spør oss om hva som helst' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Se kalenderen/ })).toHaveAttribute(
      'href',
      '/kalender',
    );
    expect(screen.getByRole('link', { name: /Bli medlem/ })).toHaveAttribute('href', '/bli-medlem');
    expect(screen.getByText(/Annenhver torsdag fra klokka 17 på Byhaugkafeen/)).toBeInTheDocument();
  });

  it('sends name, email, message, topic and locale, then shows a receipt', async () => {
    const user = userEvent.setup();
    const send = renderPage();
    await user.click(screen.getByText('Samarbeid'));
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: /Send melding/ }));

    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Kari Nordmann',
        email: 'kari@eksempel.no',
        message: 'Hei! Kan vi låne lokalet?',
        topic: 'partnership',
        locale: 'nb',
        website: '',
        elapsedMs: expect.any(Number),
      }),
    );
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Vi svarer til kari@eksempel.no');
    expect(screen.getByRole('heading', { name: 'Takk, Kari!' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send en ny melding' }));
    expect(screen.getByLabelText('Navn')).toHaveValue('');
  });

  it('shows field errors and does not send an empty form', async () => {
    const user = userEvent.setup();
    const send = renderPage();
    await user.click(screen.getByRole('button', { name: /Send melding/ }));
    expect(await screen.findByText('Skriv navnet ditt')).toBeInTheDocument();
    expect(screen.getByText('Skriv e-postadressen din')).toBeInTheDocument();
    expect(screen.getByText('Skriv en melding før du sender')).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it('points a membership question to the sign-up form', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText('Medlemskap'));
    expect(screen.getByRole('link', { name: 'Til innmeldingen' })).toHaveAttribute(
      'href',
      '/bli-medlem',
    );
  });

  it('says when the sender is rate limited, and keeps what they wrote', async () => {
    const user = userEvent.setup();
    renderPage(vi.fn().mockRejectedValue(new ContactRateLimitedError()));
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: /Send melding/ }));
    expect(await screen.findByText(/flere meldinger på kort tid/)).toBeInTheDocument();
    expect(screen.getByLabelText('Melding')).toHaveValue('Hei! Kan vi låne lokalet?');
  });

  it('offers the club address on any other failure', async () => {
    const user = userEvent.setup();
    renderPage(vi.fn().mockRejectedValue(new Error('boom')));
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: /Send melding/ }));
    expect(await screen.findByText(/send en e-post til sbsklubb@hotmail.com/)).toBeInTheDocument();
  });

  it('shows the club address instead of a dead form when the form is off', () => {
    renderPage(undefined, false);
    expect(screen.queryByRole('button', { name: /Send melding/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skriv e-post' })).toHaveAttribute(
      'href',
      'mailto:sbsklubb@hotmail.com',
    );
  });

  it('is in English when the visitor chose English, and says so to the server', async () => {
    setLocale('en');
    const user = userEvent.setup();
    const send = renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Ask us anything' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Name'), 'Kari');
    await user.type(screen.getByLabelText('Email'), 'kari@example.com');
    await user.type(screen.getByLabelText('Message'), 'Hello');
    await user.click(screen.getByRole('button', { name: /Send message/ }));
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(expect.objectContaining({ locale: 'en' })),
    );
  });
});
