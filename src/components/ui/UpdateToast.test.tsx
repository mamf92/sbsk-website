import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { UPDATE_RESET_MS, UpdateToast } from './UpdateToast';

it('announces the new version and updates on request', async () => {
  const onUpdate = vi.fn();
  render(<UpdateToast onUpdate={onUpdate} />);
  expect(screen.getByRole('status')).toHaveTextContent('Ny versjon av nettsiden er klar.');
  await userEvent.click(screen.getByRole('button', { name: 'Oppdater' }));
  expect(onUpdate).toHaveBeenCalledOnce();
});

it('shows a busy «Oppdaterer...» button after one click and ignores further clicks', async () => {
  const onUpdate = vi.fn();
  render(<UpdateToast onUpdate={onUpdate} />);
  await userEvent.click(screen.getByRole('button', { name: 'Oppdater' }));
  const busy = screen.getByRole('button', { name: 'Oppdaterer...' });
  expect(busy).toBeDisabled();
  expect(busy).toHaveAttribute('aria-busy', 'true');
  await userEvent.click(busy);
  expect(onUpdate).toHaveBeenCalledOnce();
});

it('gives the button back if the page has not reloaded in time', () => {
  vi.useFakeTimers();
  try {
    render(<UpdateToast onUpdate={vi.fn()} />);
    act(() => screen.getByRole('button', { name: 'Oppdater' }).click());
    expect(screen.getByRole('button', { name: 'Oppdaterer...' })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(UPDATE_RESET_MS);
    });
    expect(screen.getByRole('button', { name: 'Oppdater' })).toBeEnabled();
  } finally {
    vi.useRealTimers();
  }
});
