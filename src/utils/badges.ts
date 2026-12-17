import { badgeText } from '../content/badges';
import type { MyBadge } from '../supabase/queryHelpers/badges';
import type { Locale } from './locale';

/** "3 av 10 innsjekkinger" for a locked automatic badge; nothing for a manual one. */
export function progressText(badge: MyBadge, locale: Locale = 'nb'): string | undefined {
  if (badge.progress === null || badge.target === null) return undefined;
  const unit = badgeText(badge.slug).unit?.[locale];
  const of = locale === 'en' ? 'of' : 'av';
  return `${badge.progress} ${of} ${badge.target}${unit ? ` ${unit}` : ''}`;
}

/** A badge's name in `locale`, Norwegian when no translation exists. */
export function badgeName(slug: string, locale: Locale = 'nb'): string {
  const { name } = badgeText(slug);
  return (locale === 'en' && name.en) || name.nb;
}

/** What a badge is for, in `locale`, Norwegian when no translation exists. */
export function badgeDescription(slug: string, locale: Locale = 'nb'): string {
  const { description } = badgeText(slug);
  return (locale === 'en' && description.en) || description.nb;
}

/** Earned first, newest first; then locked, in the club's order (sort_order). */
export function orderBadges(badges: MyBadge[]): MyBadge[] {
  const earned = badges
    .filter((badge) => badge.awarded_at)
    .sort((a, b) => (b.awarded_at ?? '').localeCompare(a.awarded_at ?? ''));
  const locked = badges.filter((badge) => !badge.awarded_at);
  return [...earned, ...locked];
}

/**
 * The automatic badge the member is closest to: locked, with a target, the largest share of it
 * done. Ties keep the club's order, so a new member is pointed at «Første kast». Null when every
 * automatic badge is earned.
 */
export function nextBadge(badges: MyBadge[]): MyBadge | null {
  let best: MyBadge | null = null;
  let bestShare = -1;
  for (const badge of badges) {
    if (badge.awarded_at || badge.kind !== 'auto' || !badge.target) continue;
    const share = Math.min(1, (badge.progress ?? 0) / badge.target);
    if (share > bestShare) {
      best = badge;
      bestShare = share;
    }
  }
  return best;
}
