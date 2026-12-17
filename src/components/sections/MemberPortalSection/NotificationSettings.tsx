import { useEffect, useState } from 'react';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Buttons';
import { Checkbox } from '../../ui/Checkbox';
import { applyUpdate, useUpdateReady } from '../../../utils/pwa';
import { BUILD_ID } from '../../../utils/buildInfo';
import { memberPushEnabled, pushEnabled } from '../../../utils/featureFlags';
import {
  currentPushState,
  disablePush,
  enablePush,
  EnablePushError,
  getNotificationChoices,
  saveNotificationChoices,
  sendTestNotification,
  type NotificationChoices,
  type NotificationKind,
  type PushState,
} from '../../../supabase/queryHelpers/push';

// The board portal is Norwegian only, and so is everything that is for the board.
const MEMBER_CHOICES: { kind: NotificationKind; label: string }[] = [
  { kind: 'event_reminder', label: 'Påminnelse dagen før et arrangement du er påmeldt til' },
  { kind: 'club_news', label: 'Nytt innlegg fra klubben' },
];
const ADMIN_CHOICES: { kind: NotificationKind; label: string }[] = [
  { kind: 'admin_new_registration', label: 'Ny påmelding til et arrangement' },
  { kind: 'admin_new_member', label: 'Nytt medlem registrert' },
  { kind: 'admin_contact_message', label: 'Ny melding fra kontaktskjemaet' },
];

type Action = 'enable' | 'choice' | 'test' | 'disable';

function errorText(error: unknown): string {
  if (error instanceof EnablePushError) {
    const detail = error.detail
      ? ` (${error.step}: ${error.detail})`
      : ` (${error.step}: ingen svar)`;
    return `${stepText(error.step)}${detail}`;
  }
  return 'Det gikk ikke. Prøv igjen om litt.';
}

function stepText(step: string): string {
  if (step === 'permission') {
    return 'Telefonen svarte ikke på spørsmålet om varsler. Lukk appen helt, åpne den igjen og prøv på nytt.';
  }
  if (step === 'worker') {
    return 'Appen er ikke klar for varsler ennå. Last siden på nytt og prøv igjen.';
  }
  if (step === 'subscribe') {
    return 'Nettleseren svarte ikke på varsler. Sjekk at varsler er tillatt for appen i telefonens innstillinger, og prøv igjen.';
  }
  return 'Kunne ikke lagre varslene hos klubben. Sjekk nettforbindelsen og prøv igjen.';
}

/** Which build runs, and a way to take a waiting update: an installed app is reloaded rarely. */
function BuildInfo() {
  const updateReady = useUpdateReady();
  return (
    <p className="text-sm">
      Versjon: {BUILD_ID}
      {updateReady && (
        <>
          {' '}
          <Button size="xs" variant="secondary" onClick={applyUpdate}>
            Ny versjon er klar. Oppdater
          </Button>
        </>
      )}
    </p>
  );
}

/**
 * «Varsler» for the board: switch push notifications on for this device, choose which kinds,
 * send a test, switch off. The permission prompt is only ever opened from the button, never on
 * page load. Texts in a notification never name a person; the details are behind the sign-in.
 */
export function NotificationSettings({
  userId,
  isAdmin = false,
}: {
  userId: string;
  isAdmin?: boolean;
}) {
  const choicesToShow = [
    ...(memberPushEnabled ? MEMBER_CHOICES : []),
    ...(pushEnabled && isAdmin ? ADMIN_CHOICES : []),
  ];
  const [state, setState] = useState<PushState | null>(null);
  const [choices, setChoices] = useState<NotificationChoices>({});
  const [busy, setBusy] = useState<Action | null>(null);
  const [message, setMessage] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const next = await currentPushState();
      const saved = await getNotificationChoices(userId).catch(() => ({}));
      if (live) {
        setState(next);
        setChoices(saved);
      }
    })();
    return () => {
      live = false;
    };
  }, [userId]);

  const run = async (action: Action, work: () => Promise<void>) => {
    setBusy(action);
    setMessage(null);
    try {
      await work();
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  if (state === null) return null;
  const build = <BuildInfo />;

  if (state === 'unsupported') {
    return (
      <>
        <p>Denne nettleseren støtter ikke varsler fra nettsider.</p>
        {build}
      </>
    );
  }
  if (state === 'ios-needs-install') {
    return (
      <>
        <p>
          På iPhone virker varsler bare fra appen. Lagre siden på Hjem-skjermen først, og åpne den
          derfra. Guiden finner du under «Lagre styreportalen som app» på Oversikt.
        </p>
        {build}
      </>
    );
  }
  if (state === 'denied') {
    return (
      <>
        <p>
          Varsler er slått av i nettleseren. Åpne innstillingene for dette nettstedet i nettleseren,
          tillat varsler, og last siden på nytt.
        </p>
        {build}
      </>
    );
  }
  if (state === 'off') {
    return (
      <>
        <p>
          {memberPushEnabled
            ? 'Få påminnelser om arrangementer du er påmeldt til, og beskjed om nye innlegg.'
            : 'Få beskjed om nye påmeldinger, medlemmer og meldinger.'}{' '}
          Teksten nevner aldri navn.
        </p>
        <Button
          size="sm"
          loading={busy === 'enable'}
          disabled={busy !== null}
          onClick={() =>
            void run('enable', async () => {
              setState(await enablePush());
            })
          }
        >
          Slå på varsler
        </Button>
        {message && <Alert tone={message.tone}>{message.text}</Alert>}
        {build}
      </>
    );
  }

  const toggle = (kind: NotificationKind, value: boolean) => {
    const next = { ...choices, [kind]: value };
    setChoices(next);
    void run('choice', () => saveNotificationChoices(userId, next));
  };

  return (
    <>
      <p>Varsler er slått på for denne enheten. Velg hva du vil ha beskjed om.</p>
      {choicesToShow.map(({ kind, label }) => (
        <label key={kind} className="flex items-start gap-3">
          <Checkbox
            checked={choices[kind] ?? true}
            disabled={busy !== null}
            onChange={(e) => toggle(kind, e.target.checked)}
            className="mt-1"
          />
          <span>{label}</span>
        </label>
      ))}
      <div className="flex flex-wrap gap-3">
        <Button
          size="sm"
          variant="secondary"
          loading={busy === 'test'}
          disabled={busy !== null}
          onClick={() =>
            void run('test', async () => {
              const result = await sendTestNotification();
              setMessage(
                result === 'ok'
                  ? { tone: 'info', text: 'Testvarsel er sendt. Den kommer om noen sekunder.' }
                  : {
                      tone: 'error',
                      text:
                        result === 'rate_limited'
                          ? 'Du kan sende tre testvarsler i timen.'
                          : 'Testvarselet ble ikke sendt.',
                    },
              );
            })
          }
        >
          Send en testvarsling
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={busy === 'disable'}
          disabled={busy !== null}
          onClick={() =>
            void run('disable', async () => {
              await disablePush();
              setState('off');
            })
          }
        >
          Slå av varsler på denne enheten
        </Button>
      </div>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      {build}
    </>
  );
}
