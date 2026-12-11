import { Suspense } from 'react';
import { Outlet, useLoaderData, useSearchParams } from 'react-router-dom';
import { MemberBand } from '../components/sections/redesign/member/MemberBand';
import RouteFallback from '../components/sections/RouteFallback';
import { Alert } from '../components/ui/Alert';
import { PortalTabs } from '../components/ui/PortalTabs';
import type { MemberPortalData } from '../loaders/member-portal-loader';
import { useMemberT } from '../i18n';
import { badgesEnabled } from '../utils/featureFlags';
import { useTranslatedContent } from '../hooks/locale/useLocale';

/**
 * `/medlemsportal` (Min side) in the new design (docs/plans/redesign-member-portal.md): the
 * member's band, four tabs, and the tab under them. Same loader as today's page.
 */
export default function MemberPortalRedesign() {
  const { profile, me, activity, badges, paid } = useLoaderData() as MemberPortalData;
  const { t } = useMemberT();
  useTranslatedContent();
  const earned = badges ? badges.filter((badge) => badge.awarded_at).length : null;
  const [searchParams] = useSearchParams();
  // Set by `requireAdminSession` when it bounces a signed-in non-admin here (#82).
  const notAdmin = searchParams.get('reason') === 'not_admin';
  const tabs = [
    { to: '/medlemsportal', label: t('tabs.overview'), end: true },
    ...(badgesEnabled ? [{ to: '/medlemsportal/merker', label: t('tabs.badges') }] : []),
    { to: '/medlemsportal/medlemskort', label: t('tabs.card') },
    { to: '/medlemsportal/innstillinger', label: t('tabs.settings') },
  ];

  return (
    <div className="dark:bg-darkestblue text-darkestblue min-h-[60vh] bg-white dark:text-white">
      <MemberBand profile={profile} me={me} activity={activity} earned={earned} paid={paid} />
      <PortalTabs label={t('tabs.label')} tabs={tabs} />
      <div className="max-w-content mx-auto flex w-full flex-col gap-6 px-4 py-8 lg:py-10">
        {notAdmin && <Alert tone="info">{t('notAdmin')}</Alert>}
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
