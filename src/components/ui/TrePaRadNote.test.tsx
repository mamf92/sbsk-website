import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { TrePaRadNote } from './TrePaRadNote';
import type { Board } from '../../utils/ticTacToe';

// The computer takes the first free square: a fixed opponent makes the game predictable.
const firstFree = (board: Board) => board.findIndex((cell) => !cell);

function renderNote() {
  return render(<TrePaRadNote headingId="trp" className="bg-cream" computer={firstFree} />);
}

const square = (n: number) => screen.getByRole('button', { name: new RegExp(`^Rute ${n}:`) });

afterEach(() => vi.useRealTimers());

describe('TrePaRadNote', () => {
  it('is a titled section with nine named squares and both sides named', () => {
    renderNote();
    expect(screen.getByRole('region', { name: 'Tre på rad' })).toBeInTheDocument();
    for (let n = 1; n <= 9; n++) expect(square(n)).toHaveAccessibleName(`Rute ${n}: tom`);
    expect(screen.getByText('Du', { selector: 'dt' })).toBeInTheDocument();
    expect(screen.getByText('Datamaskin', { selector: 'dt' })).toBeInTheDocument();
    expect(screen.getByText('Din tur')).toBeInTheDocument();
  });

  it('places your meeple, then the computer answers after a pause', () => {
    vi.useFakeTimers();
    renderNote();
    fireEvent.click(square(5));
    expect(square(5)).toHaveAccessibleName('Rute 5: Du');
    expect(square(5)).toBeDisabled();
    expect(screen.getByText('Datamaskinen tenker …')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(600));
    expect(square(1)).toHaveAccessibleName('Rute 1: Datamaskin');
    expect(screen.getByText('Din tur')).toBeInTheDocument();
  });

  it('declares your win, counts it, and «Nytt parti» clears the board', () => {
    vi.useFakeTimers();
    renderNote();
    // You: 4, 5, 6 (middle row). The computer: 1, 2.
    for (const n of [4, 5, 6]) {
      fireEvent.click(square(n));
      act(() => vi.advanceTimersByTime(600));
    }
    expect(screen.getByText('Du vant!')).toBeInTheDocument();
    expect(screen.getAllByText('1', { selector: '.sr-only' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Nytt parti' }));
    // The computer opens the next game.
    act(() => vi.advanceTimersByTime(600));
    expect(square(1)).toHaveAccessibleName('Rute 1: Datamaskin');
    expect(square(5)).toHaveAccessibleName('Rute 5: tom');
  });
});
