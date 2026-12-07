import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Buttons';
import { Input } from '../ui/Input';
import { Alert } from '../ui/Alert';
import { linkClassesInherit } from '../ui/Link';
import { requestPasswordReset } from '../../supabase/queryHelpers/passwordReset';
import { useMemberT } from '../../i18n';

/** Today's `/glemt-passord`: the form in a navy box. */
export default function ForgotPasswordSection() {
  const { t } = useMemberT();
  return (
    <div className="bg-darkblue surface-dark max-w-form my-4 flex w-full items-center justify-center px-4 text-white">
      <div className="flex w-full flex-col gap-8 py-24">
        <div className="flex flex-col items-center gap-4">
          <h1 className="font-heading text-h1 text-center text-white">{t('forgot.title')}</h1>
          <p className="font-body w-full text-center text-white">{t('forgot.intro')}</p>
        </div>
        <div className="w-full px-8">
          <ForgotPasswordForm />
        </div>
      </div>
    </div>
  );
}

/**
 * Ask for a reset link. Shared by today's page and the new design's sheet; draws in the colour
 * of the surface it sits on.
 */
export function ForgotPasswordForm() {
  const { t } = useMemberT();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch {
      // Only a real failure (rate limit, offline) lands here; it says nothing about the account.
      setError(t('forgot.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Identical whether or not the address has an account: it must not leak who is a member. */}
      {sent ? (
        <Alert tone="success">{t('forgot.sent')}</Alert>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex w-full flex-col gap-1">
            <span className="font-body">{t('forgot.email')}</span>
            <Input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              placeholder={t('login.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" variant="primary" size="md" icon="right" loading={loading}>
            {t('forgot.submit')}
          </Button>
        </form>
      )}
      <p className="font-body text-center">
        <Link to="/login" className={`${linkClassesInherit} underline`}>
          {t('forgot.back')}
        </Link>
      </p>
    </div>
  );
}
