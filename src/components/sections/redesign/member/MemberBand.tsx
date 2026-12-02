import { useState } from 'react';
import { Link, useRevalidator } from 'react-router-dom';
import { Avatar } from '../../../ui/Avatar';
import { Button } from '../../../ui/Buttons';
import { Eyebrow } from '../../../ui/Eyebrow';
import { MembershipCardFace } from '../../../ui/MembershipCardFace';
import ProfileForm from '../../MemberPortalSection/ProfileForm';
import { editProfile } from '../../../../supabase/queryHelpers/editProfile';
import type { Profile } from '../../../../supabase/queryHelpers/getProfile';
import type { Member } from '../../../../supabase/queryHelpers/getMember';
import type { MyActivity } from '../../../../supabase/queryHelpers/getMyActivity';
import { useMemberT } from '../../../../i18n';
import { dateLocale } from '../../../../utils/eventDateFormat';
import { currentSeason } from '../../../../utils/membership';

/**
 * The top of Min side in the new design (docs/plans/redesign-member-portal.md, decision 1): the
 * member on the navy band, the membership card picture on the right with this season's stamp,
 * and their numbers as one hairline row under it.
 */
export function MemberBand({
  profile,
  me,
  activity,
  earned,
  paid,
}: {
  profile: Profile;
  me: Member | null;
  activity: MyActivity;
  /** Badges earned; null when they could not be read. */
  earned: number | null;
  paid: boolean | null;
}) {
  const { t, locale } = useMemberT();
  const [editing, setEditing] = useState(false);
  const revalidator = useRevalidator();
  const fullName = [profile.name, profile.surname].filter(Boolean).join(' ') || profile.email;
  const since = me?.member_since
    ? new Intl.DateTimeFormat(dateLocale(locale), {
        month: 'long',
        year: 'numeric',
        timeZone: 'Europe/Oslo',
      }).format(new Date(me.member_since))
    : null;
  const season = currentSeason();
  const stats = [
    { key: 'checkIns', value: activity.checkIns, label: t('band.stats.checkIns') },
    { key: 'signups', value: activity.signups, label: t('band.stats.signups') },
    { key: 'badges', value: earned, label: t('band.stats.badges') },
  ];

  return (
    <section
      aria-labelledby="portal-band-heading"
      className="bg-portal-band surface-dark dot-pattern text-white"
    >
      <div className="max-w-content mx-auto grid items-center gap-8 px-4 pt-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pt-10">
        <div className="flex min-w-0 items-start gap-4 sm:gap-6">
          <Avatar name={fullName} src={profile.photo_url ?? undefined} size="xl" />
          <div className="flex min-w-0 flex-col items-start gap-2">
            <Eyebrow>{t('band.eyebrow')}</Eyebrow>
            <h1
              id="portal-band-heading"
              className="font-heading text-display font-extrabold break-words"
            >
              {t('band.greeting', { name: profile.name || fullName })}
            </h1>
            {since && (
              <p className="font-body text-sm text-white/80">{t('band.since', { since })}</p>
            )}
            {profile.bio && <p className="font-body max-w-[60ch]">{profile.bio}</p>}
            <Button variant="primary" size="sm" className="mt-2" onClick={() => setEditing(true)}>
              {t('band.editProfile')}
            </Button>
          </div>
        </div>
        <Link
          to="/medlemsportal/medlemskort"
          aria-label={t('band.cardLink')}
          className="hidden justify-self-end lg:block"
        >
          <MembershipCardFace
            name={fullName}
            season={season}
            heading={t('card.heading', { season })}
            stamp={paid ? t('band.paidStamp') : undefined}
          />
        </Link>
      </div>
      <dl className="max-w-content mx-auto mt-8 grid grid-cols-3 border-t border-white/25 px-4">
        {stats.map((stat, i) => (
          <div
            key={stat.key}
            className={`flex flex-col-reverse gap-0.5 py-4 ${i ? 'border-l border-white/25 pl-4 sm:pl-6' : ''}`}
          >
            <dt className="font-body text-xs tracking-wide text-white/80 uppercase">
              {stat.label}
            </dt>
            <dd className="font-heading text-h2 leading-none font-extrabold">
              {stat.value ?? '–'}
            </dd>
          </div>
        ))}
      </dl>
      {editing && (
        <ProfileForm
          profile={profile}
          onSubmitProfile={(values) =>
            editProfile(values).then(() => {
              setEditing(false);
              revalidator.revalidate();
            })
          }
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
