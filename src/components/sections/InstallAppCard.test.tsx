import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstallAppCard } from './InstallAppCard';
import { BOARD_INSTALL_COPY } from '../../content/installCopy';

afterEach(() => vi.unstubAllGlobals());

describe('InstallAppCard', () => {
  it('opens a guide with a separate list for Android and for iPhone', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    render(<InstallAppCard copy={BOARD_INSTALL_COPY} />);
    await userEvent.click(screen.getByRole('button', { name: BOARD_INSTALL_COPY.button }));
    const dialog = await screen.findByRole('dialog');
    const android = within(dialog)
      .getByRole('heading', { name: /Android/ })
      .closest('section')!;
    const ios = within(dialog)
      .getByRole('heading', { name: /iPhone/ })
      .closest('section')!;
    expect(within(android).getAllByRole('listitem')).toHaveLength(4);
    expect(within(ios).getAllByRole('listitem')).toHaveLength(5);
    expect(within(dialog).getByText(/iOS 16.4/)).toBeInTheDocument();
  });

  it('shows nothing once the site runs as an installed app', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { container } = render(<InstallAppCard copy={BOARD_INSTALL_COPY} />);
    expect(container).toBeEmptyDOMElement();
  });
});
