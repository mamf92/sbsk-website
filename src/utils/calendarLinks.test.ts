import { describe, expect, it } from 'vitest';
import { googleCalendarUrl, outlookCalendarUrl } from './calendarLinks';

const timed = {
  title: 'Spillkveld, med æ',
  start: new Date('2026-12-03T16:00:00Z'),
  end: new Date('2026-12-03T21:00:00Z'),
  location: 'Byhaugkaféen, Stavanger',
  url: 'https://example.org/kalender',
};

describe('googleCalendarUrl', () => {
  it('fills in title, UTC dates, zone and place', () => {
    const url = new URL(googleCalendarUrl(timed));
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('text')).toBe('Spillkveld, med æ');
    expect(url.searchParams.get('dates')).toBe('20261203T160000Z/20261203T210000Z');
    expect(url.searchParams.get('ctz')).toBe('Europe/Oslo');
    expect(url.searchParams.get('location')).toBe('Byhaugkaféen, Stavanger');
    expect(url.searchParams.get('details')).toBe('https://example.org/kalender');
  });

  it('ends a multi-day all-day entry the day after its last day', () => {
    const url = new URL(
      googleCalendarUrl({ ...timed, allDayDate: '2027-01-29', allDayEndDate: '2027-01-31' }),
    );
    expect(url.searchParams.get('dates')).toBe('20270129/20270201');
  });

  it('writes an all-day entry as dates with an exclusive end', () => {
    const url = new URL(googleCalendarUrl({ ...timed, allDayDate: '2026-12-31' }));
    expect(url.searchParams.get('dates')).toBe('20261231/20270101');
  });
});

describe('outlookCalendarUrl', () => {
  it('fills in subject and ISO times', () => {
    const url = new URL(outlookCalendarUrl(timed));
    expect(url.hostname).toBe('outlook.live.com');
    expect(url.searchParams.get('subject')).toBe('Spillkveld, med æ');
    expect(url.searchParams.get('startdt')).toBe('2026-12-03T16:00:00Z');
    expect(url.searchParams.get('enddt')).toBe('2026-12-03T21:00:00Z');
    expect(url.searchParams.get('allday')).toBeNull();
  });

  it('marks an all-day entry', () => {
    const url = new URL(outlookCalendarUrl({ ...timed, allDayDate: '2026-12-31' }));
    expect(url.searchParams.get('allday')).toBe('true');
    expect(url.searchParams.get('enddt')).toBe('2027-01-01');
  });
});
