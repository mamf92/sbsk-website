import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameSearch, type GameSearchLabels } from './GameSearch';
import type { GameOption } from '../../utils/gameSearch';

const games: GameOption[] = [
  { _id: 'g-catan', title: 'Catan', players: '3–4', time: '60', playersMin: 3, playersMax: 4 },
  { _id: 'g-casc', title: 'Cascadia', players: '1–4', time: '45', playersMin: 1, playersMax: 4 },
  { _id: 'g-azul', title: 'Azul', players: '2–4', time: '45', playersMin: 2, playersMax: 4 },
];

const labels: GameSearchLabels = {
  label: 'Foreslå et spill',
  placeholder: 'Foreslå et spill å spille …',
  details: (g) => `${g.players} spillere`,
  onFloor: (n) => `Står på bordet · ${n} sitter`,
  newTable: 'Sett opp bord',
  sit: 'Sett deg',
  noMatch: 'Ingen spill i lista heter det.',
  hint: 'Bare spill fra klubbens Brettspill-liste kan velges.',
};

function setup(onPick = vi.fn()) {
  render(
    <GameSearch games={games} seatedByGame={{ 'g-catan': 2 }} onPick={onPick} labels={labels} />,
  );
  return { input: screen.getByRole('combobox', { name: 'Foreslå et spill' }), onPick };
}

describe('GameSearch', () => {
  it('stays closed until something is typed', () => {
    const { input } = setup();
    fireEvent.focus(input);
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('lists matching games and says which are already on the floor', () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: 'ca' } });
    expect(input).toHaveAttribute('aria-expanded', 'true');
    const options = screen.getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual([
      expect.stringContaining('Cascadia'),
      expect.stringContaining('Catan'),
    ]);
    expect(options[1]).toHaveTextContent('Står på bordet · 2 sitter');
    expect(options[0]).toHaveTextContent('1–4 spillere');
  });

  it('picks with the keyboard and clears the field', () => {
    const { input, onPick } = setup();
    fireEvent.change(input, { target: { value: 'ca' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onPick).toHaveBeenCalledWith(games[0]);
    expect(input).toHaveValue('');
  });

  it('picks with the pointer', () => {
    const { input, onPick } = setup();
    fireEvent.change(input, { target: { value: 'az' } });
    fireEvent.mouseDown(screen.getByRole('option', { name: /Azul/ }));
    expect(onPick).toHaveBeenCalledWith(games[2]);
  });

  it('says so when nothing matches, and Escape closes', () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: 'xyz' } });
    expect(screen.getByText('Ingen spill i lista heter det.')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });
});
