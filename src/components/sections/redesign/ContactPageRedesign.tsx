import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, FieldError } from '../../ui/Alert';
import { Button } from '../../ui/Buttons';
import { ChoiceChips } from '../../ui/ChoiceChips';
import { Eyebrow } from '../../ui/Eyebrow';
import { Input } from '../../ui/Input';
import { StepStrip } from '../../ui/StepStrip';
import { Textarea } from '../../ui/Textarea';
import { TextLink } from '../../ui/TextLink';
import { buttonClasses } from '../../ui/buttonClasses';
import { linkClassesInherit } from '../../ui/Link';
import { useContactT } from '../../../i18n';
import { useLocale, useTranslatedContent } from '../../../hooks/locale/useLocale';
import {
  CONTACT_MESSAGE_MAX,
  CONTACT_TOPICS,
  createContactSchema,
  type ContactTopic,
  type ContactValues,
} from '../../../schemas/contact';
import {
  ContactRateLimitedError,
  createContactMessage,
  type ContactSubmission,
} from '../../../supabase/queryHelpers/createContactMessage';
import { CLUB_EMAIL, CLUB_EMAIL_HREF, CLUB_FACEBOOK_URL } from '../../../utils/contact';
import { GAME_NIGHT } from '../../../utils/clubFacts';
import { contactFormEnabled } from '../../../utils/featureFlags';

type FieldName = keyof ContactValues;

const EMPTY: ContactValues = { name: '', email: '', message: '' };

/** The counter shows only near the limit, so it never nags a short message. */
const COUNTER_FROM = CONTACT_MESSAGE_MAX - 200;

/**
 * `/kontakt-oss` in the new design (docs/plans/redesign-contact-form.md). Paper on a band, as
 * `/bli-medlem`: who answers and quick answers on the navy band, the form on a cream sheet. On
 * a phone the form comes right after the title, and the quick answers follow it.
 *
 * Messages go through `submit_contact_message()`, which validates and rate limits on the
 * server; nothing is emailed yet. The board reads them in the Styreportal («Meldinger»).
 */
export default function ContactPageRedesign({
  send = createContactMessage,
  formEnabled = contactFormEnabled,
}: {
  /** For tests; the real call otherwise. */
  send?: (input: ContactSubmission) => Promise<void>;
  formEnabled?: boolean;
}) {
  const t = useContactT();
  const { locale } = useLocale();
  useTranslatedContent();

  return (
    <section className="bg-darkblue surface-dark dot-pattern w-full text-white">
      <div className="max-w-shell mx-auto grid items-start gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-x-12 lg:gap-y-10 lg:py-16">
        <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-1">
          <Eyebrow>{t('eyebrow')}</Eyebrow>
          <h1 className="font-heading text-display font-bold">{t('title')}</h1>
          <p className="font-body max-w-[60ch] text-lg text-white/90">{t('lead')}</p>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {formEnabled ? <ContactSheet send={send} locale={locale} /> : <EmailSheet />}
        </div>

        <div className="flex flex-col gap-8 lg:col-start-1 lg:row-start-2">
          <QuickAnswers />
          <OtherWays />
        </div>
      </div>
    </section>
  );
}

function QuickAnswers() {
  const t = useContactT();
  const items = [
    {
      q: t('quick.whenQ'),
      a: t('quick.whenA', { venue: GAME_NIGHT.venue }),
      to: '/kalender',
      link: t('quick.whenLink'),
    },
    { q: t('quick.joinQ'), a: t('quick.joinA'), to: '/bli-medlem', link: t('quick.joinLink') },
    { q: t('quick.rulesQ'), a: t('quick.rulesA'), to: '/om-oss', link: t('quick.rulesLink') },
  ];
  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-heading text-h3 font-bold">{t('quick.title')}</h2>
      <ul className="flex flex-col border-t border-white/30">
        {items.map((item) => (
          <li
            key={item.to}
            className="flex flex-col gap-1 border-b border-white/30 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
          >
            <div className="flex flex-col gap-1">
              <span className="font-heading font-bold">{item.q}</span>
              <span className="font-body text-white/85">{item.a}</span>
            </div>
            <TextLink to={item.to}>{item.link}</TextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OtherWays() {
  const t = useContactT();
  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-heading text-h3 font-bold">{t('other.title')}</h2>
      <ul className="font-body flex flex-col gap-2">
        <li>
          {t('other.email')}:{' '}
          <a href={CLUB_EMAIL_HREF} className={`${linkClassesInherit} underline`}>
            {CLUB_EMAIL}
          </a>
        </li>
        <li>
          <a
            href={CLUB_FACEBOOK_URL}
            target="_blank"
            rel="noreferrer"
            className={`${linkClassesInherit} underline`}
          >
            {t('other.facebook')}
          </a>
        </li>
        <li className="text-white/85">{t('other.visit')}</li>
      </ul>
    </div>
  );
}

/** With the form flag off: the address, so the sheet is never a dead form. */
function EmailSheet() {
  const t = useContactT();
  return (
    <div className="bg-cream text-darkestblue shadow-4 border-2 border-black">
      <div className="surface-light flex flex-col gap-4 p-5 sm:p-7">
        <h2 className="font-heading text-h2 font-bold">{t('off.title')}</h2>
        <p className="font-body">{t('off.subtitle')}</p>
        <p className="font-heading text-h3 font-bold break-all">{CLUB_EMAIL}</p>
        <a
          href={CLUB_EMAIL_HREF}
          className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
        >
          {t('off.button')}
        </a>
      </div>
    </div>
  );
}

function ContactSheet({
  send,
  locale,
}: {
  send: (input: ContactSubmission) => Promise<void>;
  locale: 'nb' | 'en';
}) {
  const t = useContactT();
  const schema = useMemo(
    () =>
      createContactSchema({
        nameMin: t('errors.nameMin'),
        emailRequired: t('errors.emailRequired'),
        emailInvalid: t('errors.emailInvalid'),
        messageRequired: t('errors.messageRequired'),
        messageMax: t('errors.messageMax', { max: CONTACT_MESSAGE_MAX }),
      }),
    [t],
  );
  const [shownAt, setShownAt] = useState(() => Date.now());
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [topic, setTopic] = useState<ContactTopic | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<{ name: string; email: string } | null>(null);

  const set = (field: FieldName, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const reset = () => {
    setValues(EMPTY);
    setTopic(null);
    setErrors({});
    setApiError(null);
    setSentTo(null);
    setShownAt(Date.now());
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApiError(null);
    const result = schema.safeParse(values);
    if (!result.success) {
      const next: Partial<Record<FieldName, string>> = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as FieldName;
        next[field] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setSending(true);
    try {
      // The honeypot goes to the server too: it drops the message and answers like a
      // success, so a bot is never told it was caught.
      await send({
        ...result.data,
        topic,
        locale,
        website: honeypot,
        elapsedMs: Date.now() - shownAt,
      });
      setSentTo({ name: result.data.name.split(/\s+/)[0], email: result.data.email });
    } catch (error) {
      setApiError(
        error instanceof ContactRateLimitedError
          ? t('errors.rateLimited', { email: CLUB_EMAIL })
          : t('errors.generic', { email: CLUB_EMAIL }),
      );
    } finally {
      setSending(false);
    }
  };

  const steps = [t('sent.steps.sent'), t('sent.steps.reading'), t('sent.steps.reply')];
  const length = values.message.length;

  return (
    <div className="bg-cream text-darkestblue shadow-4 border-2 border-black">
      <div className="flex flex-col gap-1 p-5 pb-0 sm:p-7 sm:pb-0">
        <h2 className="font-heading text-h2 font-bold">
          {sentTo ? t('sent.title', { name: sentTo.name }) : t('form.title')}
        </h2>
        <p className="font-body text-sm text-gray-500">
          {sentTo ? t('sent.subtitle') : t('form.subtitle')}
        </p>
      </div>

      {sentTo ? (
        <div className="surface-light flex flex-col gap-5 p-5 sm:p-7" role="status">
          <StepStrip steps={steps} active={2} />
          <p className="font-body">{t('sent.body', { email: sentTo.email })}</p>
          <button
            type="button"
            onClick={reset}
            className={`${linkClassesInherit} font-body w-fit cursor-pointer underline`}
          >
            {t('sent.again')}
          </button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="surface-light flex flex-col gap-5 p-5 sm:p-7 sm:pt-6"
        >
          {/* Honeypot: zero-size rather than hidden, see `ContactSection` for why. */}
          <div className="h-0 w-0 overflow-hidden opacity-0">
            <label htmlFor="contact-website" aria-hidden="true">
              {t('form.honeypot')}
            </label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-3">
            <ChoiceChips
              name="topic"
              legend={
                <>
                  {t('form.topic')} <span className="text-gray-500">{t('form.optional')}</span>
                </>
              }
              options={CONTACT_TOPICS.map((value) => ({
                value,
                label: t(`form.topics.${value}`),
              }))}
              value={topic}
              onChange={setTopic}
              disabled={sending}
            />
            {topic === 'membership' && (
              <p className="font-body border-darkestblue border-l-4 bg-white px-3 py-2 text-sm">
                {t('form.membershipHint')}{' '}
                <Link to="/bli-medlem" className={`${linkClassesInherit} underline`}>
                  {t('form.membershipLink')}
                </Link>
              </p>
            )}
          </div>

          <Field
            id="contact-name"
            label={t('form.name')}
            error={errors.name}
            input={
              <Input
                id="contact-name"
                name="name"
                autoComplete="name"
                maxLength={200}
                placeholder={t('form.namePlaceholder')}
                value={values.name}
                onChange={(e) => set('name', e.target.value)}
                invalid={Boolean(errors.name)}
                disabled={sending}
                aria-describedby={errors.name ? 'contact-name-error' : undefined}
              />
            }
          />

          <Field
            id="contact-email"
            label={t('form.email')}
            hint={t('form.emailHint')}
            error={errors.email}
            input={
              <Input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={320}
                placeholder={t('form.emailPlaceholder')}
                value={values.email}
                onChange={(e) => set('email', e.target.value)}
                invalid={Boolean(errors.email)}
                disabled={sending}
                aria-describedby={
                  errors.email ? 'contact-email-error contact-email-hint' : 'contact-email-hint'
                }
              />
            }
          />

          <Field
            id="contact-message"
            label={t('form.message')}
            error={errors.message}
            input={
              <Textarea
                id="contact-message"
                name="message"
                rows={6}
                placeholder={t('form.messagePlaceholder')}
                value={values.message}
                onChange={(e) => set('message', e.target.value)}
                invalid={Boolean(errors.message)}
                disabled={sending}
                aria-describedby={errors.message ? 'contact-message-error' : undefined}
              />
            }
            after={
              length >= COUNTER_FROM ? (
                <p
                  className={`font-body text-right text-xs ${length > CONTACT_MESSAGE_MAX ? 'text-danger font-bold' : 'text-gray-500'}`}
                  aria-live="polite"
                >
                  {t('form.counter', { count: length, max: CONTACT_MESSAGE_MAX })}
                </p>
              ) : null
            }
          />

          <div className="flex flex-col gap-3 border-t border-black pt-4">
            <p className="font-body text-sm">
              {t('form.privacy')}{' '}
              <Link to="/personvern" className={`${linkClassesInherit} underline`}>
                {t('form.privacyLink')}
              </Link>
              .
            </p>
            {apiError && <Alert>{apiError}</Alert>}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              icon="right"
              loading={sending}
              className="w-full"
            >
              {t('form.submit')}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  input,
  after,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  input: React.ReactNode;
  after?: React.ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-body text-sm">
          {label}
        </label>
        {hint && (
          <span id={`${id}-hint`} className="font-body text-xs text-gray-500">
            {hint}
          </span>
        )}
      </div>
      {input}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {after}
    </div>
  );
}
