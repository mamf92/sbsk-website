import { useState } from 'react';
import { Alert } from '../../../ui/Alert';
import { BadgeMedal } from '../../../ui/BadgeMedal';
import { BoardTrack } from '../../../ui/BoardTrack';
import { Button } from '../../../ui/Buttons';
import { Dialog } from '../../../ui/Dialog';
import { SectionHeading } from '../../../ui/SectionHeading';
import { useMemberT } from '../../../../i18n';
import { badgeArt } from '../../../../content/badgeArt';
import type { MyBadge } from '../../../../supabase/queryHelpers/badges';
import { badgeDescription, badgeName, orderBadges, progressText } from '../../../../utils/badges';
import { dateLocale } from '../../../../utils/eventDateFormat';

/**
 * «Merker» in the new design (docs/plans/redesign-member-portal.md, decisions 5 and 6): every
 * badge as a medal with its art, earned first. Automatic badges show their progress; the ones
 * the board gives sit in their own group, so a member can see how to get them. Each medal opens
 * a dialog with the large art, the text and the track.
 */
export function BadgeCollection({ badges }: { badges: MyBadge[] | null }) {
  const { t, locale } = useMemberT();
  const [open, setOpen] = useState<MyBadge | null>(null);
  const date = new Intl.DateTimeFormat(dateLocale(locale), {
    dateStyle: 'long',
    timeZone: 'Europe/Oslo',
  });

  if (badges === null) return <Alert tone="warning">{t('badges.loadFailed')}</Alert>;

  const auto = orderBadges(badges.filter((badge) => badge.kind === 'auto'));
  const manual = orderBadges(badges.filter((badge) => badge.kind === 'manual'));
  const earned = badges.filter((badge) => badge.awarded_at).length;

  const detail = (badge: MyBadge) =>
    badge.awarded_at
      ? date.format(new Date(badge.awarded_at))
      : (progressText(badge, locale) ?? t('badges.byBoard'));

  const grid = (list: MyBadge[]) => (
    <ul className="xs:grid-cols-3 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
      {list.map((badge) => {
        const name = badgeName(badge.slug, locale);
        const earnedIt = Boolean(badge.awarded_at);
        return (
          <li key={badge.slug} className="flex">
            <button
              type="button"
              onClick={() => setOpen(badge)}
              aria-label={[name, t(earnedIt ? 'badges.earned' : 'badges.locked'), detail(badge)]
                .filter(Boolean)
                .join(', ')}
              className="group focus-visible:outline-focus-ring flex w-full flex-col items-center gap-3 text-center focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <BadgeMedal
                art={badgeArt(badge.slug)}
                name={name}
                earned={earnedIt}
                progress={badge.progress}
                target={badge.target}
              />
              <span className="flex flex-col gap-0.5">
                <span className="font-heading text-sm font-bold group-hover:underline">{name}</span>
                <span className="font-body text-xs text-gray-500 dark:text-white/70">
                  {detail(badge)}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="merkesamlingen" className="flex flex-col gap-6">
        <SectionHeading
          id="merkesamlingen"
          title={t('badges.title')}
          kicker={t('badges.count', { earned, total: badges.length })}
        />
        <p className="font-body max-w-[60ch]">
          {earned === 0 ? t('badges.introNone') : t('badges.intro')}
        </p>
        {grid(auto)}
      </section>
      {manual.length > 0 && (
        <section aria-labelledby="gis-av-styret" className="flex flex-col gap-6">
          <SectionHeading
            id="gis-av-styret"
            title={t('badges.manualTitle')}
            kicker={t('badges.manualKicker')}
          />
          <p className="font-body max-w-[60ch]">{t('badges.manualIntro')}</p>
          {grid(manual)}
        </section>
      )}
      {open && (
        <Dialog title={badgeName(open.slug, locale)} onClose={() => setOpen(null)}>
          <div className="flex flex-col items-center gap-5 text-center text-white">
            <BadgeMedal
              art={badgeArt(open.slug)}
              name={badgeName(open.slug, locale)}
              earned={Boolean(open.awarded_at)}
              progress={open.progress}
              target={open.target}
              size="lg"
            />
            <p className="font-body">{badgeDescription(open.slug, locale)}</p>
            {open.awarded_at ? (
              <p className="font-body text-sm font-bold">
                {t('badges.earnedOn', { date: date.format(new Date(open.awarded_at)) })}
              </p>
            ) : open.target ? (
              <div className="flex w-full flex-col gap-2">
                <BoardTrack
                  value={open.progress ?? 0}
                  target={open.target}
                  label={progressText(open, locale) ?? ''}
                />
                <p className="font-body text-sm font-bold">{progressText(open, locale)}</p>
              </div>
            ) : (
              <p className="font-body text-sm">{t('badges.manualHow')}</p>
            )}
            <Button
              type="button"
              variant="primary"
              size="md"
              className="self-end"
              onClick={() => setOpen(null)}
            >
              {t('badges.close')}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
