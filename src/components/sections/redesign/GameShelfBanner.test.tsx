import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { GameShelfBanner } from './GameShelfBanner';
import type { BannerGame } from '../../../sanity/queryHelpers/games';

const game = (id: string): BannerGame => ({
  _id: id,
  title: id,
  image: { asset: { _ref: `image-${id}-256x256-jpg` } },
});

const renderBanner = (games: BannerGame[]) =>
  render(
    <MemoryRouter>
      <GameShelfBanner games={games} />
    </MemoryRouter>,
  );

describe('GameShelfBanner', () => {
  beforeEach(() => window.localStorage.clear());

  it('is one link to Brettspill, named by its tab', () => {
    renderBanner([game('azul'), game('root'), game('catan')]);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName('Våre spill');
    expect(links[0]).toHaveAttribute('href', '/våre-spill');
  });

  it('shows each box as a decorative square picture, tilted', () => {
    const { container } = renderBanner([game('azul'), game('root')]);
    const images = container.querySelectorAll('img');
    expect(images).toHaveLength(2);
    images.forEach((img) => {
      expect(img).toHaveAttribute('alt', '');
      expect(img.getAttribute('src')).toContain('w=256&h=256');
      expect(img.className).toMatch(/tilt-(left|right)/);
      expect(img.className).toContain('tilt-straighten');
    });
  });

  it('is one swipe row on a phone with a one-off nudge, and hides the tab there', () => {
    const { container } = renderBanner([game('azul'), game('root')]);
    const row = container.querySelector('a > span');
    expect(row?.className).toContain('overflow-x-auto');
    expect(row?.className).toContain('sm:flex-wrap');
    row?.querySelectorAll(':scope > span').forEach((box) => {
      expect(box.classList.contains('scroll-hint')).toBe(true);
      expect(box.classList.contains('flex-none')).toBe(true);
    });
    expect(screen.getByText('Våre spill').className).toContain('max-sm:sr-only');
  });

  it('stops the nudge after two visits', () => {
    window.localStorage.setItem('sbsk:scroll-hint-plays', '2');
    const { container } = renderBanner([game('azul')]);
    expect(container.querySelector('.scroll-hint')).toBeNull();
    window.localStorage.removeItem('sbsk:scroll-hint-plays');
  });

  it('renders nothing without games', () => {
    const { container } = renderBanner([]);
    expect(container).toBeEmptyDOMElement();
  });
});
