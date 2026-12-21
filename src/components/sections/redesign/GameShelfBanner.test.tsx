import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
  it('is one link to Brettspill, named by its tab', () => {
    renderBanner([game('azul'), game('root'), game('catan')]);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName('Se alle spillene våre');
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

  it('renders nothing without games', () => {
    const { container } = renderBanner([]);
    expect(container).toBeEmptyDOMElement();
  });
});
