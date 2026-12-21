import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Chip } from './Chip';
import { ChipRow } from './ChipRow';

describe('ChipRow', () => {
  it('keeps the group role and label and renders its chips', () => {
    render(
      <ChipRow role="group" aria-label="Nivå">
        <Chip>Lett</Chip>
        <Chip>Middels</Chip>
      </ChipRow>,
    );
    expect(screen.getByRole('group', { name: 'Nivå' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  // The regression: a bare `overflow-x-auto` clipped the chip's lift and press, so a click
  // showed a scrollbar on both axes. The row must carry vertical room, and stop scrolling at `sm`.
  it('leaves room for the chip lift and stops scrolling from sm', () => {
    render(<ChipRow data-testid="row" />);
    const cls = screen.getByTestId('row').className;
    expect(cls).toContain('py-1');
    expect(cls).toContain('-my-1');
    expect(cls).toContain('sm:overflow-visible');
  });
});
