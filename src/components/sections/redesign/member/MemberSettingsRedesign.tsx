import { SettingsRow } from '../../../ui/SettingsRow';
import {
  PasswordForm,
  PrivacyText,
  SignOutEverywhere,
  VisibilityToggle,
} from '../../MemberPortalSection/MemberSettingsSection';
import { NotificationSettings } from '../../MemberPortalSection/NotificationSettings';
import { useAuth } from '../../../../hooks/authContext/authContext';
import { DeleteMyAccount, DownloadMyData } from '../../MemberPortalSection/MyDataPanel';
import type { Profile } from '../../../../supabase/queryHelpers/getProfile';
import { useMemberT } from '../../../../i18n';
import {
  memberPortalEnabled,
  memberPushEnabled,
  pushEnabled,
} from '../../../../utils/featureFlags';

/**
 * «Innstillinger» in the new design (docs/plans/redesign-member-portal.md, decision 9): one list
 * of rows instead of a grid of boxes. The controls are today's, shared with the live tab.
 */
export function MemberSettingsRedesign({ profile }: { profile: Profile }) {
  const { t } = useMemberT();
  const { isAdmin } = useAuth();
  return (
    <div className="flex flex-col">
      {/* Name, photo and bio are edited from the band's «Rediger profil», said once. */}
      <SettingsRow title={t('settings.visibility.title')}>
        <VisibilityToggle profile={profile} />
      </SettingsRow>
      <SettingsRow title={t('settings.password.title')}>
        <PasswordForm />
      </SettingsRow>
      {(memberPushEnabled || (pushEnabled && isAdmin)) && (
        <SettingsRow title="Varsler">
          <NotificationSettings userId={profile.supabase_id} isAdmin={isAdmin} />
        </SettingsRow>
      )}
      <SettingsRow title={t('settings.sessions.title')}>
        <SignOutEverywhere />
      </SettingsRow>
      {/* The legal pages and the data tools exist only once member sign-up is on. */}
      {memberPortalEnabled && (
        <>
          <SettingsRow title={t('settings.privacy.title')}>
            <PrivacyText profile={profile} />
          </SettingsRow>
          <SettingsRow title={t('data.title')}>
            <DownloadMyData />
          </SettingsRow>
          <SettingsRow title={t('data.delete.rowTitle')} description={t('data.delete.rowHelp')}>
            <DeleteMyAccount profile={profile} />
          </SettingsRow>
        </>
      )}
    </div>
  );
}
