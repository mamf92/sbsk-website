import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ChoiceChips } from './ChoiceChips';

const OPTIONS = [
  { value: 'a', label: 'Medlemskap' },
  { value: 'b', label: 'Annet' },
] as const;

function Harness() {
  const [value, setValue] = useState<'a' | 'b' | null>(null);
  return (
    <ChoiceChips
      legend="Hva gjelder det?"
      name="topic"
      options={OPTIONS}
      value={value}
      onChange={setValue}
    />
  );
}

describe('ChoiceChips', () => {
  it('is a named radio group that starts empty', () => {
    render(<Harness />);
    expect(screen.getByRole('group', { name: 'Hva gjelder det?' })).toBeInTheDocument();
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
  });

  it('checks the chip that is clicked, and only that one', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('Medlemskap'));
    expect(screen.getByRole('radio', { name: 'Medlemskap' })).toBeChecked();
    await userEvent.click(screen.getByText('Annet'));
    expect(screen.getByRole('radio', { name: 'Annet' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Medlemskap' })).not.toBeChecked();
  });
});
