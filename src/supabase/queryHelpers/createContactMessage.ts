import { supabase } from '../client';
import type { ContactTopic, ContactValues } from '../../schemas/contact';
import type { Locale } from '../../utils/locale';

/** Raised when `submit_contact_message()` refuses a sender who has sent too many. */
export class ContactRateLimitedError extends Error {
  constructor() {
    super('rate_limited');
    this.name = 'ContactRateLimitedError';
  }
}

export type ContactSubmission = ContactValues & {
  topic?: ContactTopic | null;
  locale?: Locale;
  /** The honeypot field; a person leaves it empty. */
  website?: string;
  /** Milliseconds from the form appearing to the submit. Under 3 s is treated as a bot. */
  elapsedMs: number;
};

/**
 * Sends a Kontakt oss message through `public.submit_contact_message()`, the only way in: the
 * table has no insert grant. The function validates, drops honeypot and too-fast submits
 * silently, and rate limits (migration `…_contact_inbox.sql`).
 */
export async function createContactMessage(input: ContactSubmission): Promise<void> {
  const { error } = await supabase.rpc('submit_contact_message', {
    p_name: input.name,
    p_email: input.email,
    p_message: input.message,
    p_topic: input.topic ?? 'other',
    p_locale: input.locale ?? 'nb',
    p_website: input.website ?? '',
    p_elapsed_ms: Math.round(input.elapsedMs),
  });
  if (error) {
    if (error.message?.includes('rate_limited')) throw new ContactRateLimitedError();
    throw error;
  }
}
