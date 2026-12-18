import { describe, expect, it } from 'vitest';
import { buildPosterPrompt, isLongPosterLine } from './posterPrompt';

describe('buildPosterPrompt', () => {
  it('returns null when nothing is filled in', () => {
    expect(buildPosterPrompt({ title: '  ', wishes: '' })).toBeNull();
  });

  it('asks for one PNG, no PDF, no bleed and no questions', () => {
    const prompt = buildPosterPrompt({ title: 'Spillkveld' })!;
    expect(prompt).toContain('exactly ONE raster image (PNG)');
    expect(prompt).toMatch(/Do not make a PDF/);
    expect(prompt).toMatch(/Do not add bleed/);
    expect(prompt).toMatch(/Do not ask follow-up questions/);
    expect(prompt).not.toMatch(/ready-to-print/);
  });

  it('names only the lines that are there in the hierarchy', () => {
    const prompt = buildPosterPrompt({ title: 'Spillkveld', time: 'Kl. 18' })!;
    expect(prompt).toContain('the title is largest, in cream');
    expect(prompt).toContain('the time is second largest, in warm orange');
    expect(prompt).not.toContain('the place');
    expect(prompt).not.toContain('sentence sits');
  });

  it('makes a text-free poster picture from wishes alone', () => {
    const prompt = buildPosterPrompt({ wishes: 'vinterstemning' })!;
    expect(prompt).toContain('It has no text');
    expect(prompt).not.toContain('Typography');
    expect(prompt).toContain('"vinterstemning"');
    expect(prompt).not.toMatch(/text drawn|text in the|text on the|and text together/);
    expect(buildPosterPrompt({ wishes: 'vinter', file: 'pdf' })).not.toMatch(/and text together/);
  });

  it('keeps quotes from breaking out of a line', () => {
    expect(buildPosterPrompt({ title: 'Kveld "med" Catan' })).toContain(
      'Title: "Kveld \'med\' Catan"',
    );
  });
});

describe('isLongPosterLine', () => {
  it('flags many words or many characters', () => {
    expect(isLongPosterLine('Juleavslutning')).toBe(false);
    expect(isLongPosterLine('en to tre fire fem seks sju')).toBe(true);
    expect(isLongPosterLine('x'.repeat(41))).toBe(true);
  });
});

describe('buildPosterPrompt file type', () => {
  it('asks for one PDF page in A4, with no extra PNG', () => {
    const prompt = buildPosterPrompt({ title: 'Spillkveld', file: 'pdf', format: 'landscape' })!;
    expect(prompt).toContain('exactly ONE single-page PDF');
    expect(prompt).toContain('297 x 210 mm');
    expect(prompt).toMatch(/Do not return a separate PNG/);
    expect(prompt).toMatch(/Do not add bleed/);
  });
});
