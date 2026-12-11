import { useState } from 'react';
import { Link, useNavigate, useRevalidator } from 'react-router-dom';
import { Panel } from '../../ui/Panel';
import { Button } from '../../ui/Buttons';
import { Input } from '../../ui/Input';
import { Alert } from '../../ui/Alert';
import { linkClassesInherit } from '../../ui/Link';
import { setPassword, signOutEverywhere } from '../../../supabase/queryHelpers/memberAuth';
import { setShowInAttendeeLists } from '../../../supabase/queryHelpers/eventParticipants';
import { Checkbox } from '../../ui/Checkbox';
import type { Profile } from '../../../supabase/queryHelpers/getProfile';
import { errorMessage } from '../../../utils/errorMessage';
import { dateLocale } from '../../../utils/eventDateFormat';
import { MIN_PASSWORD_LENGTH } from '../RegisterSection';
import { useAuth } from '../../../hooks/authContext/authContext';
import { memberPortalEnabled, memberPushEnabled, pushEnabled } from '../../../utils/featureFlags';
import { useMemberT } from '../../../i18n';
import MyDataPanel from './MyDataPanel';
import { NotificationSettings } from './NotificationSettings';

/**
 * `/medlemsportal/innstillinger`: password, sign-in sessions, visibility and privacy, with
 * "Last ned mine data" and "Slett kontoen min" (docs/plans/gdpr.md) in "Dine data".
 *
 * The controls inside each panel are exported on their own, so the new design's settings list
 * (`MemberSettingsRedesign`) uses the same ones in its rows.
 */
export default function MemberSettingsSection({ profile }: { profile: Profile }) {
  const { t } = useMemberT();
  const { isAdmin } = useAuth();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title={t('settings.password.title')}>
        <PasswordForm />
      </Panel>
      <Panel title={t('settings.sessions.title')}>
        <SignOutEverywhere />
      </Panel>
      {/* Spans the row when the privacy panel is not there, so no panel stands alone at half width. */}
      <Panel
        title={t('settings.visibility.title')}
        className={memberPortalEnabled ? '' : 'md:col-span-2'}
      >
        <VisibilityToggle profile={profile} />
      </Panel>
      {/* The legal pages only exist once member sign-up is on (phase 3 PR 1). */}
      {memberPortalEnabled && (
        <Panel title={t('settings.privacy.title')}>
          <PrivacyText profile={profile} />
        </Panel>
      )}
      {memberPortalEnabled && <MyDataPanel profile={profile} />}
      {(memberPushEnabled || (pushEnabled && isAdmin)) && (
        <Panel title="Varsler" lang="nb" className="md:col-span-2">
          <NotificationSettings userId={profile.supabase_id} isAdmin={isAdmin} />
        </Panel>
      )}
    </div>
  );
}

/** Which terms the member accepted and when, with links to both texts. */
export function PrivacyText({ profile }: { profile: Profile }) {
  const { t, locale } = useMemberT();
  const date = new Intl.DateTimeFormat(dateLocale(locale), { dateStyle: 'long' });
  return (
    <>
      <p>
        {profile.terms_accepted_version && profile.terms_accepted_at
          ? t('settings.privacy.accepted', {
              version: profile.terms_accepted_version,
              date: date.format(new Date(profile.terms_accepted_at)),
            })
          : t('settings.privacy.notAccepted')}
      </p>
      <p>
        {t('settings.privacy.read')}{' '}
        <Link to="/personvern" className={`${linkClassesInherit} underline`}>
          {t('settings.privacy.policy')}
        </Link>{' '}
        {t('settings.privacy.and')}{' '}
        <Link to="/vilkår" className={`${linkClassesInherit} underline`}>
          {t('settings.privacy.terms')}
        </Link>
        .
      </p>
    </>
  );
}

export function VisibilityToggle({ profile }: { profile: Profile }) {
  const { t, locale } = useMemberT();
  const [show, setShow] = useState(profile.show_in_attendee_lists);
  const [saving, setSaving] = useState(false);
  const revalidator = useRevalidator();
  const [error, setError] = useState<string | null>(null);

  const change = async (next: boolean) => {
    setShow(next);
    setSaving(true);
    setError(null);
    try {
      await setShowInAttendeeLists(profile.supabase_id, next);
      // The profile comes from the parent route's loader, which tab changes do not re-run.
      revalidator.revalidate();
    } catch (err: unknown) {
      setShow(!next);
      setError(errorMessage(err, t('settings.visibility.failed'), locale));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <label className="flex items-start gap-3">
        <Checkbox
          checked={show}
          disabled={saving}
          onChange={(e) => void change(e.target.checked)}
          className="mt-1"
        />
        <span>{t('settings.visibility.label')}</span>
      </label>
      <p className="text-sm">{t('settings.visibility.help')}</p>
      {error && <Alert>{error}</Alert>}
    </>
  );
}

export function PasswordForm() {
  const { t, locale } = useMemberT();
  const [password, setPasswordValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      setMessage({
        tone: 'error',
        text: t('settings.password.tooShort', { min: MIN_PASSWORD_LENGTH }),
      });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await setPassword(password);
      setPasswordValue('');
      setMessage({ tone: 'success', text: t('settings.password.saved') });
    } catch (err: unknown) {
      setMessage({
        tone: 'error',
        text: errorMessage(err, t('settings.password.failed'), locale),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <p>{t('settings.password.intro')}</p>
      <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span>{t('settings.password.label')}</span>
          <Input
            type="password"
            name="new-password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            value={password}
            onChange={(e) => setPasswordValue(e.target.value)}
            required
          />
        </label>
        {message && <Alert tone={message.tone}>{message.text}</Alert>}
        <Button type="submit" variant="primary" size="md" loading={saving} className="self-start">
          {t('settings.password.save')}
        </Button>
      </form>
    </>
  );
}

export function SignOutEverywhere() {
  const { t, locale } = useMemberT();
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signOutAll = async () => {
    setBusy(true);
    setError(null);
    try {
      await signOutEverywhere();
    } catch (err: unknown) {
      setError(errorMessage(err, t('settings.sessions.failed'), locale));
      setBusy(false);
      return;
    }
    // Signed out already; the header catching up is not worth an error message.
    await refreshSession().catch(() => false);
    navigate('/login');
  };

  return (
    <>
      <p>{t('settings.sessions.intro')}</p>
      {error && <Alert>{error}</Alert>}
      <Button
        type="button"
        variant="secondary"
        size="md"
        loading={busy}
        onClick={() => void signOutAll()}
        className="self-start"
      >
        {t('settings.sessions.button')}
      </Button>
    </>
  );
}
