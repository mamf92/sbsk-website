import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameTable, type GameTableSeat } from './GameTable';

const seat = (name: string, me = false): GameTableSeat => ({
  key: name,
  name,
  initials: name.slice(0, 2).toUpperCase(),
  me,
});

function renderTable(props: Partial<React.ComponentProps<typeof GameTable>> = {}) {
  const onToggle = vi.fn();
  render(
    <ul>
      <GameTable
        title="Catan"
        image="https://cdn.test/catan.webp"
        seats={[seat('Kari'), seat('Et medlem')]}
        status="Mangler 1 · 3–4"
        tone="waiting"
        seated={false}
        actionLabel="Sett deg ved Catan. Mangler 1 · 3–4."
        actionText="Sett deg"
        onToggle={onToggle}
        {...props}
      />
    </ul>,
  );
  return { onToggle };
}

describe('GameTable', () => {
  it('names the table, its seats and its status', () => {
    renderTable();
    expect(screen.getByRole('heading', { name: 'Catan' })).toBeInTheDocument();
    const seats = within(screen.getByRole('list', { name: 'Catan' })).getAllByRole('listitem');
    expect(seats.map((s) => s.title)).toEqual(['Kari', 'Et medlem']);
    expect(screen.getByText('Mangler 1 · 3–4')).toBeInTheDocument();
  });

  it('is a pressable toggle that says what it does', () => {
    const { onToggle } = renderTable();
    const button = screen.getByRole('button', { name: 'Sett deg ved Catan. Mangler 1 · 3–4.' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('collapses more than eight seats into +n', () => {
    renderTable({ seats: Array.from({ length: 11 }, (_, i) => seat(`P${i}`)) });
    expect(screen.getByText('+4')).toBeInTheDocument();
  });

  it('draws «Åpen for alt» without a picture', () => {
    renderTable({ open: true, title: 'Åpen for alt', image: undefined });
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Åpen for alt' })).toBeInTheDocument();
  });
});
