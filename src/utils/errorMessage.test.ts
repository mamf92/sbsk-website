import { describe, expect, it } from 'vitest';
import {
  CODE_INVALID,
  KNOWN,
  KNOWN_EN,
  NOT_ON_LIST,
  errorMessage,
  norwegianErrorMessage,
} from './errorMessage';

describe('norwegianErrorMessage', () => {
  it('translates known Supabase messages', () => {
    expect(norwegianErrorMessage(new Error('Invalid login credentials'), 'x')).toBe(
      'Feil e-post eller passord.',
    );
    expect(norwegianErrorMessage({ message: 'Failed to fetch' }, 'x')).toMatch(
      /kontakt med serveren/,
    );
  });

  it('never passes unknown English through', () => {
    expect(norwegianErrorMessage(new Error('Profile not found'), 'Noe gikk galt.')).toBe(
      'Noe gikk galt.',
    );
    expect(norwegianErrorMessage(undefined, 'Noe gikk galt.')).toBe('Noe gikk galt.');
  });

  it('explains the sign-in code errors', () => {
    expect(norwegianErrorMessage(new Error('Database error saving new user'), 'x')).toBe(
      NOT_ON_LIST,
    );
    expect(norwegianErrorMessage(new Error('Token has expired or is invalid'), 'x')).toBe(
      CODE_INVALID,
    );
    expect(norwegianErrorMessage(new Error('User is banned'), 'x')).toMatch(/deaktivert/);
  });
});

describe('errorMessage in English', () => {
  it('has an English text for every known error', () => {
    expect(KNOWN_EN).toHaveLength(KNOWN.length);
  });
  it('maps a known error and falls back otherwise', () => {
    expect(errorMessage(new Error('Invalid login credentials'), 'x', 'en')).toBe(
      'Wrong email or password.',
    );
    expect(errorMessage(new Error('something odd'), 'Fallback', 'en')).toBe('Fallback');
  });
});
