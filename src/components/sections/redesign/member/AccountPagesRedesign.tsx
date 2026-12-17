import { AuthSheet } from '../../../ui/AuthSheet';
import { ForgotPasswordForm } from '../../ForgotPasswordSection';
import { NewPasswordForm } from '../../NewPasswordSection';
import { TwoFactorForm } from '../../TwoFactorSection';
import { useTranslatedContent } from '../../../../hooks/locale/useLocale';
import { useMemberT } from '../../../../i18n';
import { MIN_PASSWORD_LENGTH } from '../../../../schemas/password';
import type { TotpEnrollment } from '../../../../supabase/queryHelpers/mfa';

// The account pages in the new design (docs/plans/redesign-board-portal.md, decisions 9–10):
// paper on a band like /login, with today's forms on the sheet.

/** `/glemt-passord`. */
export function ForgotPasswordPageRedesign() {
  const { t } = useMemberT();
  useTranslatedContent();
  return (
    <AuthSheet
      eyebrow={t('signin.eyebrow')}
      title={t('forgot.title')}
      intro={<p>{t('forgot.intro')}</p>}
      sheetTitle={t('forgot.sheet')}
    >
      <ForgotPasswordForm />
    </AuthSheet>
  );
}

/** `/nytt-passord`, where the recovery email lands. */
export function NewPasswordPageRedesign({ linkValid }: { linkValid: boolean }) {
  const { t } = useMemberT();
  useTranslatedContent();
  return (
    <AuthSheet
      eyebrow={t('signin.eyebrow')}
      title={t('newPassword.title')}
      intro={linkValid ? <p>{t('newPassword.intro', { min: MIN_PASSWORD_LENGTH })}</p> : null}
      sheetTitle={t('newPassword.sheet')}
    >
      <NewPasswordForm linkValid={linkValid} />
    </AuthSheet>
  );
}

/** `/to-faktor`: the second step of an admin sign-in (security plan S2a). */
export function TwoFactorChallengeRedesign({ factorId, next }: { factorId: string; next: string }) {
  const { t } = useMemberT();
  useTranslatedContent();
  return (
    <AuthSheet
      eyebrow={t('twoFactor.eyebrow')}
      title={t('twoFactor.challengeTitle')}
      intro={<p>{t('twoFactor.challengeIntro')}</p>}
      sheetTitle={t('twoFactor.challengeSheet')}
    >
      <TwoFactorForm factorId={factorId} next={next} submitLabel={t('twoFactor.confirm')} />
    </AuthSheet>
  );
}

/**
 * `/to-faktor/oppsett`: connect an authenticator app. Why and how on the band, the QR code, the
 * key and the code field on the sheet. The QR code arrives from Supabase as an SVG data URI;
 * `data:` is already allowed in `img-src`.
 */
export function TwoFactorSetupRedesign({
  enrollment,
  next,
  addingBackup,
}: {
  enrollment: TotpEnrollment;
  next: string;
  addingBackup: boolean;
}) {
  const { t } = useMemberT();
  useTranslatedContent();
  return (
    <AuthSheet
      eyebrow={t('twoFactor.eyebrow')}
      title={addingBackup ? t('twoFactor.backupTitle') : t('twoFactor.setupTitle')}
      intro={
        <>
          <p>{addingBackup ? t('twoFactor.backupIntro') : t('twoFactor.setupIntro')}</p>
          <p className="text-base">{t('twoFactor.apps')}</p>
          <ol className="flex flex-col gap-3 text-base">
            {(['open', 'scan', 'type'] as const).map((step, i) => (
              <li key={step} className="flex items-center gap-3">
                <span className="bg-orange text-darkestblue font-heading flex size-8 flex-none items-center justify-center font-extrabold">
                  {i + 1}
                </span>
                {t(`twoFactor.steps.${step}`)}
              </li>
            ))}
          </ol>
        </>
      }
      sheetTitle={t('twoFactor.setupSheet')}
    >
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-5">
        <img
          src={enrollment.qrCode}
          alt={t('twoFactor.qrAlt')}
          width={160}
          height={160}
          className="flex-none border-2 border-black bg-white p-2"
        />
        <p className="font-body text-sm">
          {t('twoFactor.key')}:{' '}
          <code className="bg-darkestblue px-1 font-mono break-all text-white select-all">
            {enrollment.secret}
          </code>
        </p>
      </div>
      <TwoFactorForm
        factorId={enrollment.factorId}
        next={next}
        submitLabel={t('twoFactor.enable')}
      />
    </AuthSheet>
  );
}
