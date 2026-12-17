import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import GamesRedesign from './GamesRedesign';
import type { GameTypes } from '../sanity/queryHelpers/games';

const auth = { isAuthenticated: false, user: null as null | { id: string } };

vi.mock('../hooks/authContext/authContext', () => ({
  useAuth: () => auth,
}));

vi.mock('../utils/featureFlags', () => ({ memberPortalEnabled: true }));

const games: GameTypes[] = [
  {
    _id: 'g1',
    title: 'Tie Break',
    genre: 'Strategi · Testspill',
    difficulty: 1,
    time: '20',
    players: '2–4',
    playersMin: 2,
    playersMax: 4,
  },
  {
    _id: 'g2',
    title: 'Storgruppe',
    genre: 'Party · Testspill',
    difficulty: 3,
    time: '30',
    players: '5–8',
    playersMin: 5,
    playersMax: 8,
  },
];

function Search() {
  return <span data-testid="search">{decodeURIComponent(useLocation().search)}</span>;
}

function renderPage(url = '/våre-spill', list: GameTypes[] = games) {
  const router = createMemoryRouter(
    [
      {
        path: '/våre-spill',
        element: (
          <>
            <GamesRedesign />
            <Search />
          </>
        ),
        loader: () => ({ gamesHero: null, games: list }),
      },
    ],
    { initialEntries: [url] },
  );
  return render(<RouterProvider router={router} />);
}

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  auth.isAuthenticated = false;
  auth.user = null;
});

describe('GamesRedesign', () => {
  it('shows the title band, the discount once, and every game', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Brettspill', level: 1 })).toBeVisible();
    expect(screen.getAllByText(/Medlemmer får/)).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Bli medlem/ })).toHaveAttribute('href', '/bli-medlem');
    expect(screen.getByText('Tie Break')).toBeInTheDocument();
    expect(screen.getByText('Storgruppe')).toBeInTheDocument();
  });

  it('falls back to the club’s own collection when Sanity has no games', async () => {
    renderPage('/våre-spill', []);
    expect(await screen.findByText('Wingspan')).toBeInTheDocument();
  });

  it('puts the level filter in the URL and counts the hits', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Avansert' }));
    // The filter writes the URL through a router navigation, which React runs as a transition:
    // on a busy CI runner it can land after the click resolves (red on main after #410).
    await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent('?nivå=avansert'));
    expect(screen.getByRole('status')).toHaveTextContent('1 spill');
    expect(screen.queryByText('Tie Break')).not.toBeInTheDocument();
  });

  it('reads players from the URL, matching on overlap', async () => {
    renderPage('/våre-spill?spillere=5%2B');
    expect(await screen.findByText('Storgruppe')).toBeInTheDocument();
    expect(screen.queryByText('Tie Break')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '5+' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('says so when nothing matches, and «Nullstill» brings every game back', async () => {
    renderPage('/våre-spill?q=finnesikke');
    expect(await screen.findByText('Ingen spill passer')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Nullstill/ }));
    expect(await screen.findByText('Tie Break')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Søk etter spill' })).toHaveValue('');
  });

  it('tells a member the code is copied, and opens the discount dialog on «Kjøp»', async () => {
    auth.isAuthenticated = true;
    auth.user = { id: 'u1' };
    renderPage();
    expect(await screen.findByText(/Koden kopieres/)).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('link', { name: /Kjøp med −15 % rabatt/ })[0]);
    expect(await screen.findByRole('dialog', { name: 'Rabattkode kopiert' })).toBeInTheDocument();
  });

  it('shows the code without claiming it was copied when the browser refuses the clipboard', async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error('NotAllowedError'));
    auth.isAuthenticated = true;
    auth.user = { id: 'u1' };
    renderPage();
    await userEvent.click(
      (await screen.findAllByRole('link', { name: /Kjøp med −15 % rabatt/ }))[0],
    );
    const dialog = await screen.findByRole('dialog', { name: 'Rabattkode' });
    expect(dialog).toHaveTextContent('Bruk koden SBSK15');
    expect(dialog).not.toHaveTextContent('er kopiert');
  });
});
