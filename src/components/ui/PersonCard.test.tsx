import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PersonCard } from './PersonCard';

describe('PersonCard', () => {
  it('names the person in an h3 with role and the whole bio', () => {
    const bio = 'Har vært med siden starten, og forklarer gjerne reglene til nye spillere.';
    render(<PersonCard name="Anne Berg" role="Leder" bio={bio} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Anne Berg' })).toBeInTheDocument();
    expect(screen.getByText('Leder')).toBeInTheDocument();
    expect(screen.getByText(bio)).toBeInTheDocument();
  });

  it('shows initials without a portrait, and hides the avatar from screen readers', () => {
    const { container } = render(<PersonCard name="Anne Berg" />);

    expect(screen.getByText('AB')).toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Anne Berg' })).not.toBeInTheDocument();
  });

  it('shows the portrait when one is passed', () => {
    const { container } = render(
      <PersonCard name="Anne Berg" imageUrl="https://example.test/anne.jpg" />,
    );

    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.test/anne.jpg');
    expect(screen.queryByText('AB')).not.toBeInTheDocument();
  });

  it('keeps the bio line breaks Studio typed, with blank lines collapsed', () => {
    render(<PersonCard name="Anne Berg" bio={'Mobil: 12345678\n\nE-post: anne@example.test'} />);

    const bio = screen.getByText(/Mobil: 12345678/);
    expect(bio.textContent).toBe('Mobil: 12345678\nE-post: anne@example.test');
    expect(bio).toHaveClass('whitespace-pre-line');
  });
});
