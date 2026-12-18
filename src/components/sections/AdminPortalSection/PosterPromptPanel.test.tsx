import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PosterPromptPanel from './PosterPromptPanel';

describe('PosterPromptPanel', () => {
  afterEach(() => vi.restoreAllMocks());

  it('marks every field as optional', () => {
    render(<PosterPromptPanel />);
    for (const label of [
      'Overskrift',
      'Én kort setning',
      'Dato',
      'Klokkeslett',
      'Sted',
      'Motiv og stemning',
    ])
      expect(screen.getByLabelText(`${label} (valgfritt)`)).toBeVisible();
  });

  it('asks for something instead of copying an empty prompt', async () => {
    const user = userEvent.setup();
    render(<PosterPromptPanel />);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');

    await user.click(screen.getByRole('button', { name: 'Kopier prompt' }));

    expect(screen.getByText('Fyll inn minst ett felt først.')).toBeVisible();
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies the house prompt with the typed text and leaves empty fields out', async () => {
    const user = userEvent.setup();
    render(<PosterPromptPanel />);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');

    await user.type(screen.getByLabelText(/^Overskrift/), 'Juleavslutning');
    await user.type(screen.getByLabelText(/^Dato/), '13. desember');
    await user.type(screen.getByLabelText(/^Sted/), 'Klubbhuset');
    await user.type(screen.getByLabelText(/^Motiv og stemning/), 'koselig julestemning');
    await user.click(screen.getByRole('button', { name: 'Kopier prompt' }));

    const prompt = writeText.mock.calls[0][0];
    expect(prompt).toContain('Title: "Juleavslutning"');
    expect(prompt).toContain('Date: "13. desember"');
    expect(prompt).toContain('Place: "Klubbhuset"');
    expect(prompt).not.toContain('Time:');
    expect(prompt).not.toContain('Sentence:');
    expect(prompt).toContain('"koselig julestemning"');
    expect(prompt).toContain('never write it as text');
    expect(prompt).toContain('#002F5F');
    expect(prompt).toContain('1024 x 1536 pixels');
    expect(prompt).toContain('exactly ONE raster image (PNG)');
    expect(screen.getByText(/Prompten er kopiert/)).toBeVisible();
  });

  it('switches to a landscape poster', async () => {
    const user = userEvent.setup();
    render(<PosterPromptPanel />);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');

    await user.type(screen.getByLabelText(/^Overskrift/), 'Turnering');
    await user.click(screen.getByLabelText('Liggende'));
    await user.click(screen.getByRole('button', { name: 'Kopier prompt' }));

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('1536 x 1024 pixels'));
  });

  it('warns gently when the title is long', async () => {
    const user = userEvent.setup();
    render(<PosterPromptPanel />);

    await user.type(
      screen.getByLabelText(/^Overskrift/),
      'Husk Board Game Masters, håper mange kan komme også neste gang',
    );

    expect(screen.getByText(/Lang tekst blir ofte stavet feil/)).toBeVisible();
  });

  it('says so when the clipboard is blocked', async () => {
    const user = userEvent.setup();
    render(<PosterPromptPanel />);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('blocked'));

    await user.type(screen.getByLabelText(/^Overskrift/), 'Turnering');
    await user.click(screen.getByRole('button', { name: 'Kopier prompt' }));

    expect(screen.getByText('Kunne ikke kopiere. Prøv igjen.')).toBeVisible();
  });
});

describe('PosterPromptPanel file type', () => {
  it('asks for one PDF when PDF is chosen', async () => {
    const user = userEvent.setup();
    render(<PosterPromptPanel />);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');

    await user.type(screen.getByLabelText(/^Overskrift/), 'Turnering');
    await user.click(screen.getByLabelText('PDF'));
    await user.click(screen.getByRole('button', { name: 'Kopier prompt' }));

    const prompt = writeText.mock.calls[0][0];
    expect(prompt).toContain('exactly ONE single-page PDF');
    expect(prompt).toContain('210 x 297 mm');
    expect(prompt).not.toContain('pixels');
  });
});
