import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BadgeMedal } from './BadgeMedal';
import { BoardTrack } from './BoardTrack';
import { CopyCode } from './CopyCode';
import { MembershipPass } from './MembershipPass';
import { SettingsRow } from './SettingsRow';

describe('BadgeMedal', () => {
  it('shows the art greyed with a progress arc while locked', () => {
    const { container } = render(
      <BadgeMedal art="/a.webp" name="Stamgjest" earned={false} progress={3} target={10} />,
    );
    expect(container.querySelector('img')?.className).toContain('grayscale');
    const arc = container.querySelector('circle');
    expect(arc?.getAttribute('stroke-dasharray')).toBe('30 100');
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the art in colour on an orange ring once earned, with no arc', () => {
    const { container } = render(<BadgeMedal art="/a.webp" name="Stamgjest" earned />);
    expect(container.querySelector('img')?.className).not.toContain('grayscale');
    expect(container.querySelector('.border-orange')).not.toBeNull();
    expect(container.querySelector('circle')).toBeNull();
  });

  it('falls back to the initial when a badge has no art yet', () => {
    render(<BadgeMedal name="nytt-merke" earned={false} />);
    expect(screen.getByText('N')).toBeInTheDocument();
  });
});

describe('BoardTrack', () => {
  it('has one space per step for a short goal, filled up to the progress', () => {
    const { container } = render(<BoardTrack value={3} target={4} label="3 av 4" />);
    expect(screen.getByRole('img', { name: '3 av 4' })).toBeInTheDocument();
    const spaces = container.querySelectorAll('span');
    expect(spaces).toHaveLength(4);
    expect([...spaces].filter((space) => space.className.includes('bg-orange'))).toHaveLength(3);
  });

  it('shows a long goal as tenths', () => {
    const { container } = render(<BoardTrack value={7} target={25} label="7 av 25" />);
    const spaces = container.querySelectorAll('span');
    expect(spaces).toHaveLength(10);
    expect([...spaces].filter((space) => space.className.includes('bg-orange'))).toHaveLength(2);
  });

  it('keeps the meeple off the board before the first step', () => {
    const { container } = render(<BoardTrack value={0} target={1} label="0 av 1" />);
    expect(container.querySelector('svg')?.getAttribute('class')).toContain('invisible');
  });
});

describe('CopyCode', () => {
  const labels = { copy: 'Kopier', copied: 'Kopiert!', failed: 'Skriv den selv.' };

  it('copies the code and says so', async () => {
    const copy = vi.fn().mockResolvedValue(undefined);
    render(<CopyCode code="SBSK15" labels={labels} copy={copy} />);
    await userEvent.click(screen.getByRole('button', { name: 'Kopier' }));
    expect(copy).toHaveBeenCalledWith('SBSK15');
    expect(screen.getByRole('button', { name: 'Kopiert!' })).toBeInTheDocument();
  });

  it('keeps the code readable and explains when the clipboard refuses', async () => {
    render(<CopyCode code="SBSK15" labels={labels} copy={() => Promise.reject(new Error('no'))} />);
    await userEvent.click(screen.getByRole('button', { name: 'Kopier' }));
    expect(screen.getByRole('status')).toHaveTextContent('Skriv den selv.');
    expect(screen.getByText('SBSK15')).toBeInTheDocument();
  });
});

describe('MembershipPass', () => {
  it('shows the name, the status and the code', () => {
    render(
      <MembershipPass
        name="Kari Nordmann"
        heading="Medlemskort 2026"
        status="Betalt for 2026"
        paid
        token="0123 4567"
        qr={<svg role="img" aria-label="QR-kode" />}
      />,
    );
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument();
    expect(screen.getByText('Betalt for 2026').className).toContain('bg-success');
    expect(screen.getByRole('img', { name: 'QR-kode' })).toBeInTheDocument();
    expect(screen.getByText('0123 4567')).toBeInTheDocument();
  });
});

describe('SettingsRow', () => {
  it('is a region named by its heading', () => {
    render(
      <SettingsRow title="Passord" description="Valgfritt">
        <button type="button">Lagre</button>
      </SettingsRow>,
    );
    const region = screen.getByRole('region', { name: 'Passord' });
    expect(region).toContainElement(screen.getByRole('button', { name: 'Lagre' }));
    expect(screen.getByText('Valgfritt')).toBeInTheDocument();
  });
});
