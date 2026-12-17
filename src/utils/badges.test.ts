import { describe, expect, it } from 'vitest';
import type { MyBadge } from '../supabase/queryHelpers/badges';
import { badgeDescription, badgeName, nextBadge, progressText } from './badges';
import { badgeArt } from '../content/badgeArt';
import { BADGES } from '../content/badges';

const badge = (slug: string, progress: number | null, target: number | null, earned = false) =>
  ({
    slug,
    kind: target === null ? 'manual' : 'auto',
    awarded_at: earned ? '2026-10-01T18:00:00Z' : null,
    progress,
    target,
  }) as MyBadge;

describe('badge helpers', () => {
  it('says progress in both languages', () => {
    expect(progressText(badge('regular', 3, 10))).toBe('3 av 10 innsjekkinger');
    expect(progressText(badge('regular', 3, 10), 'en')).toBe('3 of 10 check-ins');
    expect(progressText(badge('teacher', null, null))).toBeUndefined();
  });

  it('names and describes a badge in English, Norwegian when there is no translation', () => {
    expect(badgeName('regular', 'en')).toBe('Regular');
    expect(badgeDescription('regular', 'en')).toBe('Checked in 10 times.');
    expect(badgeName('unknown-slug', 'en')).toBe('unknown-slug');
  });

  it('picks the automatic badge closest to done, in the club order on a tie', () => {
    const badges = [
      badge('first-roll', 1, 1, true),
      badge('regular', 7, 10),
      badge('veteran', 7, 25),
      badge('all-rounder', 2, 3),
      badge('teacher', null, null),
    ];
    expect(nextBadge(badges)?.slug).toBe('regular');
    expect(nextBadge([badge('first-roll', 0, 1), badge('masters', 0, 1)])?.slug).toBe('first-roll');
    expect(nextBadge([badge('first-roll', 1, 1, true), badge('teacher', null, null)])).toBeNull();
  });

  it('has art for every badge the club seeds', () => {
    for (const slug of Object.keys(BADGES)) expect(badgeArt(slug), slug).toBeTruthy();
    expect(badgeArt('not-a-badge')).toBeUndefined();
  });

  it('has English for every badge', () => {
    for (const [slug, text] of Object.entries(BADGES)) {
      expect(text.name.en, slug).toBeTruthy();
      expect(text.description.en, slug).toBeTruthy();
    }
  });
});
