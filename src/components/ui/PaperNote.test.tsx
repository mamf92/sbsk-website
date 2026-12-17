import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PaperNote } from './PaperNote';

describe('PaperNote', () => {
  it('renders its content on the cream paper', () => {
    render(<PaperNote icon={<span data-testid="icon" />}>Medlemmer får rabatt</PaperNote>);
    expect(screen.getByText('Medlemmer får rabatt').closest('.bg-cream')).not.toBeNull();
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });
});
