import './zodSetup';
import { z } from 'zod';

/** The longest message the form and `submit_contact_message()` accept. */
export const CONTACT_MESSAGE_MAX = 2000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactSchemaMessages = {
  nameMin: string;
  emailRequired: string;
  emailInvalid: string;
  messageRequired: string;
  messageMax: string;
};

/**
 * The Kontakt oss form's validation, with the messages in the visitor's language. Runs on
 * submit, not on every keystroke. The same bounds are enforced again on the server by
 * `public.submit_contact_message()` (migration `…_contact_inbox.sql`), so a direct call cannot
 * store more than the form can.
 */
export function createContactSchema(messages: ContactSchemaMessages) {
  return z.object({
    name: z.string().trim().min(2, messages.nameMin).max(200, messages.nameMin),
    email: z
      .string()
      .trim()
      .min(1, messages.emailRequired)
      .max(320, messages.emailInvalid)
      .regex(EMAIL_PATTERN, messages.emailInvalid),
    message: z
      .string()
      .trim()
      .min(1, messages.messageRequired)
      .max(CONTACT_MESSAGE_MAX, messages.messageMax),
  });
}

/** The Norwegian schema, used by the old Kontakt oss page. */
export const contactSchema = createContactSchema({
  nameMin: 'Navn må være minst 2 tegn',
  emailRequired: 'E-post er påkrevd',
  emailInvalid: 'Ugyldig e-post — må inneholde @ og et domene',
  messageRequired: 'Skriv en melding før du sender',
  messageMax: `Meldingen kan være maks ${CONTACT_MESSAGE_MAX} tegn`,
});

export type ContactValues = z.infer<typeof contactSchema>;

export const CONTACT_TOPICS = ['membership', 'event', 'partnership', 'other'] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
