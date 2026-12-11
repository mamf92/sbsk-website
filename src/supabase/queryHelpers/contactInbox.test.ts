import { describe, expect, it, vi } from 'vitest';
import { replyToMessage, type ContactMessage } from './contactInbox';

vi.mock('../client', () => ({ supabase: {} }));

const message = (over: Partial<ContactMessage> = {}): ContactMessage => ({
  id: 'c1',
  created_at: '2026-12-10T12:00:00Z',
  name: 'Kari Nordmann',
  email: 'kari+test@example.test',
  message: 'Kan vi låne lokalet?\nHilsen Kari',
  topic: 'other',
  locale: 'nb',
  status: 'new',
  assigned_to: null,
  assigned_at: null,
  done_at: null,
  done_by: null,
  ...over,
});

const params = (href: string) => new URL(href).searchParams;

describe('replyToMessage', () => {
  it('builds a subject that survives a mail program reading the link as Windows-1252', () => {
    const { href } = replyToMessage(message());
    const subject = params(href).get('subject') ?? '';
    expect(subject).toBe('Sv: Annet - Stavanger Brettspillklubb');
    // Every byte of the encoded subject is ASCII, so no charset can turn it into «â€“».
    expect(subject).toMatch(/^[\x20-\x7e]+$/);
    expect(href).toContain('subject=Sv%3A%20Annet%20-%20Stavanger%20Brettspillklubb&');
  });

  it('answers in English with «Re:» to an English message', () => {
    const { href } = replyToMessage(message({ locale: 'en', topic: 'membership' }));
    expect(params(href).get('subject')).toBe('Re: Medlemskap - Stavanger Brettspillklubb');
    expect(params(href).get('body')).toMatch(/^Hi Kari,/);
  });

  it('encodes the body as UTF-8 with %20 for spaces, and quotes the message', () => {
    const { href } = replyToMessage(message());
    expect(href).not.toContain('+');
    expect(href).toContain('l%C3%A5ne');
    const body = params(href).get('body') ?? '';
    expect(body).toMatch(/^Hei Kari,/);
    expect(body).toContain('> Kan vi låne lokalet?\n> Hilsen Kari');
  });

  it('keeps the address readable and encodes what is not safe in it', () => {
    const { href } = replyToMessage(message());
    expect(href.startsWith('mailto:kari%2Btest@example.test?')).toBe(true);
  });
});
