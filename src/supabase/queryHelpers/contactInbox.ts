import { supabase } from '../client';
import type { ContactTopic } from '../../schemas/contact';
import { CLUB_EMAIL } from '../../utils/contact';

// The board's inbox «Meldinger» (docs/plans/board-inbox.md). Reads are aal2 admins only (RLS);
// every change is a SECURITY DEFINER function that checks admin_session() and stamps who and
// when on the server (migration …_contact_inbox.sql).

export type ContactStatus = 'new' | 'in_progress' | 'done' | 'spam';

export interface ContactMessage {
  id: string;
  created_at: string;
  name: string;
  email: string;
  message: string;
  topic: ContactTopic;
  locale: 'nb' | 'en';
  status: ContactStatus;
  /** `members.id` of the board member who has it. */
  assigned_to: string | null;
  assigned_at: string | null;
  done_at: string | null;
  done_by: string | null;
}

export interface ContactNote {
  id: string;
  message_id: string;
  author_id: string | null;
  body: string;
  created_at: string;
}

const MESSAGE_COLUMNS =
  'id, created_at, name, email, message, topic, locale, status, assigned_to, assigned_at, done_at, done_by';

/** Every message the retention rule has kept (12 months), newest first. */
export async function getContactMessages(): Promise<ContactMessage[]> {
  const { data, error } = await supabase
    .from('contact_messages')
    .select(MESSAGE_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ContactMessage[];
}

export async function getContactNotes(): Promise<ContactNote[]> {
  const { data, error } = await supabase
    .from('contact_message_notes')
    .select('id, message_id, author_id, body, created_at')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ContactNote[];
}

/** For the badge on the «Meldinger» tab. */
export async function getNewContactCount(): Promise<number> {
  const { count, error } = await supabase
    .from('contact_messages')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'new');
  if (error) throw error;
  return count ?? 0;
}

async function call(fn: string, args: Record<string, unknown>): Promise<void> {
  const { error } = await supabase.rpc(fn, args);
  if (error) throw error;
}

/** «Jeg tar den». */
export const takeContactMessage = (id: string) => call('contact_take', { p_id: id });

/** «Gi til …»: only an active board member is accepted by the server. */
export const assignContactMessage = (id: string, memberId: string) =>
  call('contact_assign', { p_id: id, p_member: memberId });

export const setContactStatus = (id: string, status: ContactStatus) =>
  call('contact_set_status', { p_id: id, p_status: status });

export const addContactNote = (id: string, body: string) =>
  call('contact_add_note', { p_id: id, p_body: body });

export async function deleteContactMessage(id: string): Promise<void> {
  const { error } = await supabase.from('contact_messages').delete().eq('id', id);
  if (error) throw error;
}

export const TOPIC_LABELS: Record<ContactTopic, string> = {
  membership: 'Medlemskap',
  event: 'Arrangement',
  partnership: 'Samarbeid',
  other: 'Annet',
};

/**
 * How the board answers a message. Today: a `mailto:` for the board member's own mail app,
 * with the message quoted. This is the email seam (board-inbox.md section 6): when the club's
 * email service is connected, the inbox sends from the club address instead, and only this
 * helper and the reply button change.
 */
export function replyToMessage(message: ContactMessage): { kind: 'mailto'; href: string } {
  const english = message.locale === 'en';
  // ASCII only. The link itself is correct UTF-8, but some mail programs (classic Outlook on
  // Windows among them) read a mailto's bytes as Windows-1252, which turned an en dash into
  // «â€“» in the subject (Dec 2026). A plain hyphen reads the same everywhere.
  const subject = `${english ? 'Re' : 'Sv'}: ${TOPIC_LABELS[message.topic]} - Stavanger Brettspillklubb`;
  const quoted = message.message
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
  const greeting = english
    ? `Hi ${message.name.split(/\s+/)[0]},`
    : `Hei ${message.name.split(/\s+/)[0]},`;
  const sign = english
    ? 'Best regards,\nStavanger Brettspillklubb'
    : 'Hilsen\nStavanger Brettspillklubb';
  const body = `${greeting}\n\n\n\n${sign}\n${CLUB_EMAIL}\n\n${quoted}`;
  // RFC 6068: every header value percent-encoded as UTF-8, spaces as %20 (never «+»).
  const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return {
    kind: 'mailto',
    href: `mailto:${encodeURIComponent(message.email).replaceAll('%40', '@')}?${query}`,
  };
}
