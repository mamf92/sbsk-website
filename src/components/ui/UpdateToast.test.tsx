import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { UpdateToast } from './UpdateToast';

it('announces the new version and updates on request', async () => {
  const onUpdate = vi.fn();
  render(<UpdateToast onUpdate={onUpdate} />);
  expect(screen.getByRole('status')).toHaveTextContent('Ny versjon av nettsiden er klar.');
  await userEvent.click(screen.getByRole('button', { name: 'Oppdater' }));
  expect(onUpdate).toHaveBeenCalledOnce();
});
