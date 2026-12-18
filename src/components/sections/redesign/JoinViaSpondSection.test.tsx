import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import JoinViaSpondSection from './JoinViaSpondSection';
import { setLocale } from '../../../utils/locale';

function renderPage(groupUrl: string | null = null) {
  render(
    <MemoryRouter initialEntries={['/bli-medlem']}>
      <JoinViaSpondSection groupUrl={groupUrl} />
    </MemoryRouter>,
  );
}

afterEach(() => setLocale('nb'));

describe('JoinViaSpondSection', () => {
  it('shows the three Spond steps with the group code', () => {
    renderPage();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Bli med i klubben' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Følg oss på Spond' })).toBeInTheDocument();
    const steps = screen.getAllByRole('listitem').filter((li) => li.closest('ol'));
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveTextContent('Last ned Spond-appen.');
    expect(steps[2]).toHaveTextContent('CAMVT');
  });

  it('copies the code', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Kopier koden' }));
    expect(await navigator.clipboard.readText()).toBe('CAMVT');
    expect(screen.getByRole('button', { name: 'Kopiert!' })).toBeInTheDocument();
  });

  it('links to Spond until the group has its own invite link', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /Gå til Spond/ })).toHaveAttribute(
      'href',
      'https://www.spond.com/',
    );
  });

  it('opens the club group by default', () => {
    render(
      <MemoryRouter initialEntries={['/bli-medlem']}>
        <JoinViaSpondSection />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /Last ned\/Åpne Spond/ })).toHaveAttribute(
      'href',
      'https://spond.com/invite/CAMVT',
    );
    expect(screen.getByText(/se hvem som kommer til spillkvelder/)).toBeInTheDocument();
  });

  it('opens the group once it has an invite link', () => {
    renderPage('https://example.com/group');
    expect(screen.getByRole('link', { name: /Last ned\/Åpne Spond/ })).toHaveAttribute(
      'href',
      'https://example.com/group',
    );
  });

  it('is in English when the visitor chose English', async () => {
    setLocale('en');
    renderPage();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Join the club' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Download the Spond app.')).toBeInTheDocument();
  });
});
