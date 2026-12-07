import { Link } from 'react-router-dom';
import { Avatar } from '../../../ui/Avatar';
import { buttonClasses } from '../../../ui/buttonClasses';
import { Eyebrow } from '../../../ui/Eyebrow';
import { HairlineStats, type HairlineStat } from '../../../ui/HairlineStats';
import type { Profile } from '../../../../supabase/queryHelpers/getProfile';
import type { MembersSummaryCounts } from '../../../../utils/membership';
import { currentSeason } from '../../../../utils/membership';

export interface BoardBandProps {
  profile: Profile;
  counts: MembersSummaryCounts;
  /** False when payment status could not be read: no «Ikke betalt» number then. */
  paymentsKnown: boolean;
  /** Null when the read failed. */
  newMessages: number | null;
  /** Null when the read failed; undefined in a build without member sign-up (no stat then). */
  applications?: number | null;
  /** Door mode: one slim line, so the scanner and search sit above the fold on a phone. */
  compact?: boolean;
}

/**
 * The top of the board portal in the new design (docs/plans/redesign-board-portal.md,
 * decision 1): the club, not the admin. What is waiting on the board as one row of numbers,
 * each a link into the tab that handles it. The admin's own profile and numbers are on Min side.
 */
export function BoardBand({
  profile,
  counts,
  paymentsKnown,
  newMessages,
  applications,
  compact = false,
}: BoardBandProps) {
  const fullName = [profile.name, profile.surname].filter(Boolean).join(' ') || profile.email;
  const season = currentSeason();
  const stats: HairlineStat[] = [
    {
      key: 'messages',
      label: 'Nye meldinger',
      value: newMessages,
      to: '/styreportal/meldinger',
      attention: true,
    },
    ...(applications !== undefined
      ? [
          {
            key: 'applications',
            label: 'Søknader',
            value: applications,
            to: '/styreportal/medlemmer',
            attention: true,
          },
        ]
      : []),
    ...(paymentsKnown
      ? [
          {
            key: 'unpaid',
            label: `Ikke betalt ${season}`,
            value: counts.unpaid,
            to: '/styreportal/medlemmer?betalt=nei',
            attention: true,
          },
        ]
      : []),
    {
      key: 'active',
      label: 'Aktive medlemmer',
      value: counts.active,
      to: '/styreportal/medlemmer',
    },
  ];

  return (
    <section
      aria-labelledby="portal-band-heading"
      className="bg-portal-band surface-dark dot-pattern text-white"
    >
      <div
        className={`max-w-content mx-auto flex flex-col gap-6 px-4 sm:flex-row sm:items-end sm:justify-between ${
          compact ? 'py-5' : 'pt-8 lg:pt-10'
        }`}
      >
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          {!compact && <Avatar name={fullName} src={profile.photo_url ?? undefined} size="xl" />}
          <div className="flex min-w-0 flex-col items-start gap-2">
            <Eyebrow>Styreportal</Eyebrow>
            <h1
              id="portal-band-heading"
              className={`font-heading font-extrabold break-words ${compact ? 'text-h2' : 'text-display'}`}
            >
              Hei, {profile.name || fullName}!
            </h1>
          </div>
        </div>
        {!compact && (
          <div className="flex flex-wrap gap-2">
            <Link to="/studio" className={buttonClasses({ variant: 'primary', size: 'sm' })}>
              Innholdsredigering
            </Link>
            <Link to="/medlemsportal" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              Min side
            </Link>
          </div>
        )}
      </div>
      {compact ? null : <HairlineStats label="Dette venter på styret" stats={stats} />}
    </section>
  );
}
