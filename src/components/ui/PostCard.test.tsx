import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PostCard, type PostCardProps } from './PostCard';

const base: PostCardProps = {
  to: '/innlegg/hostprogrammet',
  title: 'Høstprogrammet er klart',
  subtitle: 'Spillkvelder annenhver torsdag.',
  category: { label: 'Nyheter', swatch: 'bg-darkblue' },
  date: { label: '19. august 2026', dateTime: '2026-08-19T09:00:00Z' },
};

const renderCard = (props: Partial<PostCardProps> = {}) =>
  render(
    <MemoryRouter>
      <PostCard {...base} {...props} />
    </MemoryRouter>,
  );

describe('PostCard', () => {
  it('is one link to the post, with the title as a heading inside it', () => {
    renderCard();
    const link = screen.getByRole('link', { name: /Høstprogrammet er klart/ });
    expect(link).toHaveAttribute('href', '/innlegg/hostprogrammet');
    expect(screen.getByRole('heading', { level: 3, name: base.title })).toBeInTheDocument();
    expect(screen.getByText('19. august 2026').closest('time')).toHaveAttribute(
      'datetime',
      base.date.dateTime,
    );
  });

  it('shows the excerpt and «Les hele» only on the lead', () => {
    const { unmount } = renderCard({ variant: 'lead', excerpt: 'Sommeren er over …' });
    expect(screen.getByText('Sommeren er over …')).toBeInTheDocument();
    expect(screen.getByText('Les hele')).toBeInTheDocument();
    unmount();
    renderCard({ variant: 'row', excerpt: 'Sommeren er over …' });
    expect(screen.queryByText('Sommeren er over …')).not.toBeInTheDocument();
    expect(screen.queryByText('Les hele')).not.toBeInTheDocument();
  });

  it('leaves the subtitle out of the compact card', () => {
    renderCard({ variant: 'compact' });
    expect(screen.queryByText(base.subtitle!)).not.toBeInTheDocument();
  });

  it('uses the photo when there is one, with an empty alt', () => {
    const { container } = renderCard({ image: 'https://cdn.sanity.io/x.jpg' });
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('marks an unread post «Ny» and drops the date when there is none', () => {
    renderCard({ fresh: true, date: { label: '', dateTime: '' } });
    expect(screen.getByText('Ny')).toBeInTheDocument();
    expect(document.querySelector('time')).toBeNull();
  });

  it('takes lift-card and no competing transition utility', () => {
    renderCard();
    const classes = screen.getByRole('link').className.split(/\s+/);
    expect(classes).toContain('lift-card');
    expect(classes.some((c) => c.startsWith('transition'))).toBe(false);
  });
});
