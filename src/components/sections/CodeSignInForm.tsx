import { useState } from 'react';
import { Button } from '../ui/Buttons';
import { Input } from '../ui/Input';
import { Alert } from '../ui/Alert';
import { useAuthActions, MemberDisabledError, type SignInResult } from '../../hooks/useAuthActions';
import { errorMessage } from '../../utils/errorMessage';
import { useMemberT } from '../../i18n';

type Step = 'email' | 'code';

interface CodeSignInFormProps {
  /** Carried over from the password form, so the member does not type it twice. */
  initialEmail?: string;
  onSignedIn: (result: SignInResult) => void;
  /** Shown under the form, e.g. a way back to the password form. */
  footer?: React.ReactNode;
}

export const CODE_SENT =
  'Vi har sendt en kode til e-posten din. Koden virker i 10 minutter. Sjekk søppelpost hvis du ikke finner den.';

/**
 * Sign in with a one-time code sent by email. Also how a member creates their login: the first
 * code for a listed email creates it (phase 3 decision 4). A code rather than a magic link,
 * because a link opens in whatever browser the mail app picks (decision 3).
 */
export default function CodeSignInForm({
  initialEmail = '',
  onSignedIn,
  footer,
}: CodeSignInFormProps) {
  const { t, locale } = useMemberT();
  const { requestSignInCode, signInWithCode } = useAuthActions();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendCode = async (event?: React.SubmitEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await requestSignInCode(email);
      setCode('');
      setStep('code');
    } catch (err: unknown) {
      setError(errorMessage(err, t('code.sendFailed'), locale));
    } finally {
      setLoading(false);
    }
  };

  const verify = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      onSignedIn(await signInWithCode(email, code));
    } catch (err: unknown) {
      setError(
        err instanceof MemberDisabledError
          ? t('login.disabled')
          : errorMessage(err, t('login.failed'), locale),
      );
    } finally {
      setLoading(false);
    }
  };

  if (step === 'code') {
    return (
      <form onSubmit={verify} className="flex flex-col gap-5">
        <Alert tone="info">{t('code.sent')}</Alert>
        <label className="flex w-full flex-col gap-1">
          <span className="font-body">{t('code.label')}</span>
          <Input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,10}"
            maxLength={10}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            autoFocus
          />
        </label>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" variant="primary" size="md" icon="right" loading={loading}>
          {t('login.submit')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={() => void sendCode()}
          disabled={loading}
        >
          {t('code.resend')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => {
            setStep('email');
            setError(null);
          }}
        >
          {t('code.otherEmail')}
        </Button>
        {footer}
      </form>
    );
  }

  return (
    <form onSubmit={sendCode} className="flex flex-col gap-5">
      <label className="flex w-full flex-col gap-1">
        <span className="font-body">{t('login.email')}</span>
        <Input
          type="email"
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
        {t('code.send')}
      </Button>
      {footer}
    </form>
  );
}
