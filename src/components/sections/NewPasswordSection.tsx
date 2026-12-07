import { useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../ui/Buttons';
import { Input } from '../ui/Input';
import { Alert, FieldError } from '../ui/Alert';
import { linkClassesInherit } from '../ui/Link';
import { MIN_PASSWORD_LENGTH, newPasswordSchema } from '../../schemas/password';
import { useAutofillSync } from '../../hooks/useAutofillSync';
import { updatePassword } from '../../supabase/queryHelpers/passwordReset';
import { useMemberT } from '../../i18n';

/** Today's `/nytt-passord`: the form (or the expired-link message) in a navy box. */
export default function NewPasswordSection({ linkValid }: { linkValid: boolean }) {
  const { t } = useMemberT();
  return (
    <div className="bg-darkblue surface-dark max-w-form my-4 flex w-full items-center justify-center px-4 text-white">
      <div className="flex w-full flex-col gap-8 py-24">
        <h1 className="font-heading text-h1 text-center text-white">{t('newPassword.title')}</h1>
        <div className="w-full px-8">
          <NewPasswordForm linkValid={linkValid} />
        </div>
      </div>
    </div>
  );
}

/**
 * Set a new password behind the recovery email, or say the link is spent. Shared by today's
 * page and the new design's sheet; draws in the colour of the surface it sits on.
 */
export function NewPasswordForm({ linkValid }: { linkValid: boolean }) {
  const { t } = useMemberT();
  const navigate = useNavigate();
  const errorId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Password managers can fill both fields without firing `change`; see LoginSection.
  useAutofillSync(formRef, ['password', 'confirm'], (filled) => {
    if (filled.password !== undefined) setPassword(filled.password);
    if (filled.confirm !== undefined) setConfirm(filled.confirm);
  });

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApiError(null);
    const parsed = newPasswordSchema.safeParse({ password, confirm });
    if (!parsed.success) {
      // The schema's own messages are Norwegian; say the same in the page's language.
      const next: { password?: string; confirm?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'confirm') next.confirm ??= t('newPassword.mismatch');
        else next.password ??= t('newPassword.tooShort', { min: MIN_PASSWORD_LENGTH });
      }
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      await updatePassword(parsed.data.password);
      navigate('/login?reason=password_changed', { replace: true });
    } catch {
      setApiError(t('newPassword.failed'));
    } finally {
      setLoading(false);
    }
  };

  if (!linkValid) {
    return (
      <div className="flex flex-col gap-5">
        <Alert>{t('newPassword.expired')}</Alert>
        <Link to="/glemt-passord" className={`${linkClassesInherit} text-center underline`}>
          {t('newPassword.resend')}
        </Link>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <label className="flex w-full flex-col gap-1">
        <span className="font-body">{t('newPassword.password')}</span>
        <Input
          type="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          invalid={!!fieldErrors.password}
          aria-describedby={fieldErrors.password ? `${errorId}-p` : undefined}
        />
        {fieldErrors.password && (
          <FieldError id={`${errorId}-p`}>{fieldErrors.password}</FieldError>
        )}
      </label>
      <label className="flex w-full flex-col gap-1">
        <span className="font-body">{t('newPassword.confirm')}</span>
        <Input
          type="password"
          name="confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          invalid={!!fieldErrors.confirm}
          aria-describedby={fieldErrors.confirm ? `${errorId}-c` : undefined}
        />
        {fieldErrors.confirm && <FieldError id={`${errorId}-c`}>{fieldErrors.confirm}</FieldError>}
      </label>
      {apiError && <Alert>{apiError}</Alert>}
      <Button type="submit" variant="primary" size="md" icon="right" loading={loading}>
        {t('newPassword.submit')}
      </Button>
    </form>
  );
}
