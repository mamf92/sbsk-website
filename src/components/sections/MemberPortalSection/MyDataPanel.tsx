import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Buttons';
import { Dialog } from '../../ui/Dialog';
import { Input } from '../../ui/Input';
import { Panel } from '../../ui/Panel';
import {
  checkCanEraseMyAccount,
  eraseMyAccount,
  exportFileName,
  exportMyData,
  removeMyPhotos,
} from '../../../supabase/queryHelpers/gdpr';
import {
  sendSignInCode,
  signOutHere,
  verifySignInCode,
} from '../../../supabase/queryHelpers/memberAuth';
import type { Profile } from '../../../supabase/queryHelpers/getProfile';
import { downloadJson } from '../../../utils/downloadJson';
import { errorMessage } from '../../../utils/errorMessage';
import { useMemberT } from '../../../i18n';

/** The calls this panel makes; the real ones unless a test passes its own. */
export type MyDataActions = {
  exportData: () => Promise<unknown>;
  download: (data: unknown, fileName: string) => void;
  /** Raises `reauth_required` or `last_admin` when the erasure would be refused. */
  check: () => Promise<void>;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  removePhotos: (userId: string) => Promise<void>;
  erase: (confirm: string) => Promise<void>;
  signOutHere: () => Promise<void>;
};

const realActions: MyDataActions = {
  exportData: exportMyData,
  download: downloadJson,
  check: checkCanEraseMyAccount,
  sendCode: sendSignInCode,
  verifyCode: verifySignInCode,
  removePhotos: removeMyPhotos,
  erase: eraseMyAccount,
  // The login no longer exists; this only clears the session stored in this browser.
  signOutHere,
};

function errorText(error: unknown): string {
  return typeof error === 'object' && error !== null && 'message' in error
    ? String((error as { message: unknown }).message)
    : '';
}

/**
 * "Dine data" on `/medlemsportal/innstillinger` (docs/plans/gdpr.md steps 2–3): download a copy
 * of everything the club holds, and delete the account for good.
 */
export default function MyDataPanel({
  profile,
  actions = realActions,
}: {
  profile: Profile;
  actions?: MyDataActions;
}) {
  const { t } = useMemberT();
  return (
    <Panel title={t('data.title')} className="md:col-span-2">
      <MyDataControls profile={profile} actions={actions} />
    </Panel>
  );
}

/**
 * The text and the two buttons, without the panel. The new design's settings list uses the two
 * halves in rows of their own (`DownloadMyData`, `DeleteMyAccount`).
 */
export function MyDataControls({
  profile,
  actions = realActions,
}: {
  profile: Profile;
  actions?: MyDataActions;
}) {
  return (
    <DownloadMyData actions={actions}>
      <DeleteMyAccount profile={profile} actions={actions} />
    </DownloadMyData>
  );
}

/** «Last ned mine data»: what the file holds, and the button. `children` sit beside it. */
export function DownloadMyData({
  actions = realActions,
  children,
}: {
  actions?: MyDataActions;
  children?: React.ReactNode;
}) {
  const { t, locale } = useMemberT();
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const download = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      actions.download(await actions.exportData(), exportFileName());
    } catch (err) {
      setDownloadError(
        errorText(err).includes('rate_limited')
          ? t('data.rateLimited')
          : errorMessage(err, t('data.downloadFailed'), locale),
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <p>{t('data.intro')}</p>
      {downloadError && <Alert>{downloadError}</Alert>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          size="md"
          loading={downloading}
          onClick={() => void download()}
        >
          {t('data.download')}
        </Button>
        {children}
      </div>
    </>
  );
}

/** «Slett kontoen min» and the dialog it opens. */
export function DeleteMyAccount({
  profile,
  actions = realActions,
}: {
  profile: Profile;
  actions?: MyDataActions;
}) {
  const { t } = useMemberT();
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <Button type="button" variant="danger" size="md" onClick={() => setDeleting(true)}>
        {t('data.delete.button')}
      </Button>
      {deleting && (
        <DeleteAccountDialog
          profile={profile}
          actions={actions}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}

type Step = 'confirm' | 'code';

function DeleteAccountDialog({
  profile,
  actions,
  onClose,
}: {
  profile: Profile;
  actions: MyDataActions;
  onClose: () => void;
}) {
  const { t, locale } = useMemberT();
  const navigate = useNavigate();
  const wordId = useId();
  const codeId = useId();
  const [step, setStep] = useState<Step>('confirm');
  const [word, setWord] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmWord = t('data.delete.word');
  // The word is the visitor's language's; the database always gets its own «SLETT» below.
  const confirmed = word.trim().toUpperCase() === confirmWord;

  // The check comes first: a refused erasure (old sign-in, last admin) must not have removed
  // the photos already.
  const erase = async () => {
    await actions.check();
    await actions.removePhotos(profile.supabase_id);
    await actions.erase('SLETT');
    await actions.signOutHere().catch(() => undefined);
    navigate('/konto-slettet', { replace: true });
  };

  // Proof that the person holding this phone is the member: a new code by email.
  const askForCode = async () => {
    await actions.sendCode(profile.email);
    setCode('');
    setStep('code');
  };

  const fail = async (err: unknown) => {
    const text = errorText(err);
    if (text.includes('last_admin')) {
      setError(t('data.delete.lastAdmin'));
    } else if (text.includes('reauth_required')) {
      try {
        await askForCode();
      } catch (sendError) {
        setError(errorMessage(sendError, t('data.delete.sendFailed'), locale));
      }
    } else {
      setError(errorMessage(err, t('data.delete.failed'), locale));
    }
  };

  const confirm = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!confirmed) return;
    setBusy(true);
    setError(null);
    try {
      await erase();
    } catch (err) {
      await fail(err);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await actions.verifyCode(profile.email, code);
    } catch (err) {
      setError(errorMessage(err, t('data.delete.codeInvalid'), locale));
      setBusy(false);
      return;
    }
    try {
      await erase();
    } catch (err) {
      await fail(err);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    try {
      await actions.sendCode(profile.email);
    } catch (err) {
      setError(errorMessage(err, t('data.delete.sendFailed'), locale));
    }
  };

  const cancel = (
    <Button
      type="button"
      variant="tertiary"
      size="md"
      className="border border-white/50"
      onClick={onClose}
    >
      {t('data.delete.cancel')}
    </Button>
  );

  return (
    <Dialog title={t('data.delete.title')} onClose={onClose}>
      {step === 'confirm' ? (
        <form className="flex flex-col gap-4" onSubmit={(e) => void confirm(e)}>
          <p>{t('data.delete.what')}</p>
          <p>{t('data.delete.payments')}</p>
          <div className="flex flex-col gap-1">
            <label htmlFor={wordId}>{t('data.delete.confirmLabel', { word: confirmWord })}</label>
            <Input
              id={wordId}
              name="confirm"
              autoComplete="off"
              value={word}
              onChange={(e) => setWord(e.target.value)}
            />
          </div>
          {error && <Alert>{error}</Alert>}
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            {cancel}
            <Button
              type="submit"
              variant={confirmed ? 'danger' : 'disabled'}
              size="md"
              loading={busy}
            >
              {t('data.delete.button')}
            </Button>
          </div>
        </form>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={(e) => void verify(e)}>
          <p>{t('data.delete.codeSent', { email: profile.email })}</p>
          <div className="flex flex-col gap-1">
            <label htmlFor={codeId}>{t('data.delete.codeLabel')}</label>
            <Input
              id={codeId}
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          {error && <Alert>{error}</Alert>}
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            className="self-start"
            onClick={() => void resend()}
          >
            {t('data.delete.resend')}
          </Button>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            {cancel}
            <Button
              type="submit"
              variant={code.trim() ? 'danger' : 'disabled'}
              size="md"
              loading={busy}
            >
              {t('data.delete.button')}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
