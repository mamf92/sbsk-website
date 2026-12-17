import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import AboutUsRedesign from './AboutUsRedesign';
import type { AboutPageTypes } from '../sanity/queryHelpers/about-page';
import type { BoardMemberTypes } from '../sanity/queryHelpers/board-members';

vi.mock('../sanity/sanityImageUrl', () => {
  const builder = {
    width: () => builder,
    height: () => builder,
    fit: () => builder,
    auto: () => builder,
    url: () => 'https://example.test/image.jpg',
  };
  return { urlFor: () => builder };
});

function renderPage(
  aboutPage: AboutPageTypes | null,
  boardMembers: BoardMemberTypes[] = [],
  boardFailed = false,
) {
  const router = createMemoryRouter(
    [
      {
        path: '/om-oss',
        element: <AboutUsRedesign />,
        loader: () => ({ aboutPage, boardMembers, boardFailed }),
      },
    ],
    { initialEntries: ['/om-oss'] },
  );
  return render(<RouterProvider router={router} />);
}

describe('AboutUsRedesign', () => {
  it('shows the Studio text in the band and the story', async () => {
    renderPage({
      clubTitle: 'Om Stavanger Brettspillklubb',
      clubIntro: 'Klubben samler brettspillentusiaster.',
      clubBody: ['Første avsnitt.', 'Andre avsnitt.'],
      boardTitle: 'Styret vårt',
      boardIntro: 'Frivillige som driver klubben.',
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Om Stavanger Brettspillklubb' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Klubben samler brettspillentusiaster.')).toBeInTheDocument();
    expect(screen.getByText('Andre avsnitt.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Styret vårt' })).toBeInTheDocument();
    expect(screen.getByText('Frivillige som driver klubben.')).toBeInTheDocument();
  });

  it('never shows lorem ipsum, a stock photo or a made-up board without Studio content', async () => {
    const { container } = renderPage(null);

    expect(await screen.findByRole('heading', { level: 1, name: 'Om klubben' })).toBeVisible();
    expect(screen.getByText(/Annenhver torsdag møtes vi på Byhaugkafeen/)).toBeInTheDocument();
    expect(screen.queryByText(/Lorem ipsum/)).not.toBeInTheDocument();
    expect(screen.queryByText('Astrid Lindgren')).not.toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
  });

  it('hands each fact on to the page that owns it', async () => {
    renderPage(null);

    expect(await screen.findByRole('heading', { level: 2, name: 'Kort fortalt' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Se kalenderen/ })).toHaveAttribute(
      'href',
      '/kalender',
    );
    expect(screen.getByRole('link', { name: /Bli medlem/ })).toHaveAttribute('href', '/bli-medlem');
    expect(screen.getByRole('link', { name: /Skriv til oss/ })).toHaveAttribute(
      'href',
      '/kontakt-oss',
    );
  });

  it('lists the board from the Studio, one h3 per person', async () => {
    renderPage(null, [
      { _id: 'm1', name: 'Gila Fischer', role: 'Styremedlem' },
      { _id: 'm2', name: 'Ola Nordmann', role: 'Leder', bio: 'Har vært med lenge.' },
    ]);

    expect(await screen.findByRole('heading', { level: 3, name: 'Gila Fischer' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 3, name: 'Ola Nordmann' })).toBeVisible();
    expect(screen.getByText('Har vært med lenge.')).toBeInTheDocument();
  });

  it('puts the Studio photo on the band with its credit', async () => {
    renderPage({
      image: { asset: { _ref: 'image-abc-800x600-jpg' } },
      imageSource: { imageSourceName: 'Kari Foto', imageSourceUrl: 'https://example.test/kari' },
    });

    expect(await screen.findByRole('link', { name: 'Kari Foto' })).toHaveAttribute(
      'href',
      'https://example.test/kari',
    );
    expect(document.querySelector('img')).toHaveAttribute('src', 'https://example.test/image.jpg');
  });

  it('says so when the board could not be loaded', async () => {
    renderPage(null, [], true);

    expect(await screen.findByText('Fikk ikke hentet styret')).toBeInTheDocument();
  });
});
