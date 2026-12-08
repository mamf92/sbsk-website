import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionMenu } from './ActionMenu';

function setup() {
  const edit = vi.fn();
  const remove = vi.fn();
  render(
    <ActionMenu
      label="Mer"
      name="Flere valg for Kari"
      items={[
        { key: 'edit', label: 'Rediger', onSelect: edit },
        { key: 'remove', label: 'Deaktiver', onSelect: remove, danger: true },
      ]}
    />,
  );
  return { edit, remove, user: userEvent.setup() };
}

describe('ActionMenu', () => {
  it('is closed until the trigger is pressed, then runs the chosen action and closes', async () => {
    const { edit, user } = setup();
    const trigger = screen.getByRole('button', { name: 'Flere valg for Kari' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('menuitem', { name: 'Rediger' }));
    expect(edit).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('puts a taking-away action after a separator', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Flere valg for Kari' }));
    expect(screen.getByRole('separator')).toBeInTheDocument();
  });

  it('walks the rows with the arrow keys and returns to the trigger on Escape', async () => {
    const { user } = setup();
    const trigger = screen.getByRole('button', { name: 'Flere valg for Kari' });
    await user.click(trigger);
    const [first, second] = screen.getAllByRole('menuitem');
    first.focus();
    await user.keyboard('{ArrowDown}');
    expect(second).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(first).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
