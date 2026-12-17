import { Link } from 'react-router-dom';
import { MemberInstallCard } from '../../MemberPortalSection/MemberInstallCard';
import { Alert } from '../../../ui/Alert';
import { BadgeMedal } from '../../../ui/BadgeMedal';
import { BoardTrack } from '../../../ui/BoardTrack';
import { CopyCode } from '../../../ui/CopyCode';
import { DateStamp } from '../../../ui/DateStamp';
import { RsvpButton } from '../../../ui/RsvpButton';
import { SectionHeading } from '../../../ui/SectionHeading';
import { TextLink } from '../../../ui/TextLink';
import { linkClassesInherit } from '../../../ui/Link';
import { useEventSignups } from '../../../../hooks/useEventSignups';
import { useMemberT } from '../../../../i18n';
import { badgeArt } from '../../../../content/badgeArt';
import { MEMBER_BENEFITS } from '../../../../content/memberBenefits';
import type { AdminEvent } from '../../../../sanity/queryHelpers/admin-events';
import type { MyBadge } from '../../../../supabase/queryHelpers/badges';
import { badgeDescription, badgeName, nextBadge, progressText } from '../../../../utils/badges';
import { timeRange } from '../../../../utils/eventDateFormat';
import { eventLink } from '../../../../utils/eventLinks';
import {
  badgesEnabled,
  eventSignupEnabled,
  gameTablesEnabled,
  redesignEnabled,
} from '../../../../utils/featureFlags';
import type { MemberOverviewData } from '../../../../loaders/member-overview-loader';

/**
 * Min side's «Oversikt» in the new design (docs/plans/redesign-member-portal.md, decisions 3, 4
 * and 7): the member's sign-ups and suggestions on the left, the next badge and the partner
 * discount on the right. On a phone the right column follows the sign-ups.
 */
export function MemberOverviewRedesign({
  data,
  badges,
  now = new Date(),
}: {
  data: MemberOverviewData;
  /** From the portal's band loader; null when they could not be read. */
  badges: MyBadge[] | null;
  /** For tests; the real clock otherwise. */
  now?: Date;
}) {
  const { t } = useMemberT();
  const signups = useEventSignups({ ...data, now });
  const { joined, counts, pending, mine, openSuggestions, toggle, failed } = signups;

  const row = (event: AdminEvent) => (
    <EventRow
      key={event._id}
      event={event}
      attending={joined.has(event._id)}
      coming={counts[event._id] ?? 0}
      busy={pending === event._id}
      locked={pending !== null && pending !== event._id}
      onToggle={() => void toggle(event)}
    />
  );

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-12">
      <div className="flex min-w-0 flex-col gap-10">
        {data.failed && <Alert tone="warning">{t('overview.loadFailed')}</Alert>}
        {failed && (
          <Alert>
            {t(failed.leaving ? 'overview.leaveFailed' : 'overview.joinFailed', {
              title: failed.event.title,
            })}
          </Alert>
        )}
        {/* Sign-ups and suggestions only with event sign-up on (src/config/features.ts). */}
        {eventSignupEnabled && (
          <section aria-labelledby="mine-pameldinger" className="flex flex-col gap-2">
            <SectionHeading
              id="mine-pameldinger"
              title={t('overview.mine.title')}
              kicker={t('overview.mine.kicker')}
              action={<TextLink to="/kalender">{t('overview.calendarLink')}</TextLink>}
            />
            {mine.length > 0 ? (
              <ul>{mine.map(row)}</ul>
            ) : (
              <p className="font-body py-4">{t('overview.mine.empty')}</p>
            )}
          </section>
        )}
        {eventSignupEnabled && openSuggestions.length > 0 && (
          <section aria-labelledby="forslag-til-deg" className="flex flex-col gap-2">
            <SectionHeading
              id="forslag-til-deg"
              title={t('overview.suggestions.title')}
              kicker={t('overview.suggestions.kicker')}
            />
            <ul>{openSuggestions.map(row)}</ul>
          </section>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-8">
        {badgesEnabled && <NextBadgeCard badges={badges} />}
        <BenefitsCard />
        <MemberInstallCard />
      </div>
    </div>
  );
}

function EventRow({
  event,
  attending,
  coming,
  busy,
  locked,
  onToggle,
}: {
  event: AdminEvent;
  attending: boolean;
  coming: number;
  busy: boolean;
  locked: boolean;
  onToggle: () => void;
}) {
  const { t, locale } = useMemberT();
  // Festivals carry dates without a time; they are not offered here (the loader leaves them out),
  // but a sign-up to one fetched by id still renders sensibly.
  const start = new Date(event._type === 'festival' ? `${event.start}T12:00:00Z` : event.start);
  const end = new Date(event._type === 'festival' ? `${event.end}T12:00:00Z` : event.end);
  const link = eventLink(
    {
      _id: event._id,
      detailPath: undefined,
      hasDetailPage: event.hasDetailPage,
      eventSlug: event.slug ?? undefined,
    },
    // Min side is for members only: a game night links to its member page (Spillbordet).
    { member: redesignEnabled && gameTablesEnabled },
  );
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-black/15 py-4 last:border-b-0 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-5 dark:border-white/15">
      <DateStamp start={start} locale={locale} className="row-span-2 self-start sm:row-span-1" />
      <div className="font-body flex min-w-0 flex-col gap-0.5">
        <Link
          to={link}
          className={`${linkClassesInherit} font-heading text-h4 font-bold break-words`}
        >
          {event.title}
        </Link>
        <span className="text-sm">
          {[event._type === 'festival' ? null : timeRange(start, end, locale), event.location]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <span className="text-sm text-gray-500 dark:text-white/70">
          {t('overview.coming', { count: coming })}
        </span>
      </div>
      <RsvpButton
        attending={attending}
        joinLabel={t('overview.join')}
        attendingLabel={t('overview.attending')}
        leaveLabel={t('overview.leave')}
        ariaLabel={t(attending ? 'overview.leaveAria' : 'overview.joinAria', {
          title: event.title,
        })}
        disabled={locked || busy}
        onClick={onToggle}
        className="col-start-2 justify-self-start sm:col-start-3 sm:row-start-1"
      />
    </li>
  );
}

/** «Neste merke»: the automatic badge closest to done, with its board track. */
function NextBadgeCard({ badges }: { badges: MyBadge[] | null }) {
  const { t, locale } = useMemberT();
  const next = badges ? nextBadge(badges) : null;
  return (
    <section
      aria-labelledby="neste-merke"
      className="bg-cream text-darkestblue surface-light shadow-3 dark:shadow-accent-2 flex flex-col gap-4 border-2 border-black p-5 sm:p-6"
    >
      <h2 id="neste-merke" className="font-heading text-h3 font-bold">
        {t('overview.nextBadge.title')}
      </h2>
      {badges === null ? (
        <p className="font-body">{t('badges.loadFailed')}</p>
      ) : next ? (
        <>
          <div className="flex items-center gap-4">
            <BadgeMedal
              art={badgeArt(next.slug)}
              name={badgeName(next.slug, locale)}
              earned={false}
              progress={next.progress}
              target={next.target}
            />
            <div className="font-body flex min-w-0 flex-col gap-1">
              <p className="font-heading text-h4 font-bold">{badgeName(next.slug, locale)}</p>
              <p className="text-sm">{badgeDescription(next.slug, locale)}</p>
            </div>
          </div>
          <BoardTrack
            value={next.progress ?? 0}
            target={next.target ?? 1}
            label={progressText(next, locale) ?? ''}
          />
          <p className="font-body text-sm font-bold">{progressText(next, locale)}</p>
        </>
      ) : (
        <p className="font-body">{t('overview.nextBadge.allDone')}</p>
      )}
      <TextLink to="/medlemsportal/merker">{t('overview.nextBadge.allLink')}</TextLink>
    </section>
  );
}

/** The partners' member discounts, said once (decision 7). */
function BenefitsCard() {
  const { t } = useMemberT();
  return (
    <section aria-labelledby="medlemsfordeler" className="flex flex-col gap-4">
      <h2 id="medlemsfordeler" className="font-heading text-h3 font-bold">
        {t('overview.benefits.title')}
      </h2>
      <ul className="flex flex-col gap-4">
        {MEMBER_BENEFITS.map((benefit) => (
          <li
            key={benefit.key}
            className="bg-darkblue surface-dark dot-pattern shadow-accent-2 flex flex-col gap-3 border-2 border-black p-5 text-white"
          >
            <p className="font-heading text-h3 font-extrabold">
              {t('overview.benefits.discount', {
                percent: benefit.discountPercent,
                partner: benefit.partner,
              })}
            </p>
            <p className="font-body text-sm text-white/85">{t('overview.benefits.how')}</p>
            <CopyCode
              code={benefit.code}
              labels={{
                copy: t('overview.benefits.copy'),
                copied: t('overview.benefits.copied'),
                failed: t('overview.benefits.copyFailed'),
              }}
            />
            <a
              href={benefit.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${linkClassesInherit} font-body text-sm font-bold underline`}
            >
              {t('overview.benefits.shopLink', { partner: benefit.partner })}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
