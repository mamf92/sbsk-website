import { describe, expect, it } from 'vitest';
import {
  allowedOrigin,
  backoffMinutes,
  isAllowedPushEndpoint,
  isBase64Url,
  isEnabled,
  isKnownKind,
  KINDS,
  render,
  sendTime,
} from './notifications';

describe('render', () => {
  it('speaks Norwegian unless the person chose English', () => {
    expect(render('admin_new_member', 'nb').title).toBe('Nytt medlem');
    expect(render('admin_new_member', 'en').title).toBe('New member');
    expect(render('admin_new_member', null).title).toBe('Nytt medlem');
  });

  it('puts a public title into a reminder and a news note', () => {
    expect(render('event_reminder', 'nb', { title: 'Spillkveld', time: '18:00' })).toEqual({
      title: 'I morgen',
      body: 'Spillkveld kl. 18:00',
    });
    expect(render('event_reminder', 'en', { title: 'Game night', time: '18:00' }).body).toBe(
      'Game night at 18:00',
    );
    expect(render('club_news', 'nb', { title: 'Ny sesong' }).body).toBe('Ny sesong');
  });

  it('falls back to the plain text when there is nothing to fill in', () => {
    expect(render('club_news', 'nb', {}).body).toBe('Det er lagt ut en ny nyhet.');
    expect(render('club_news', 'nb', { title: 42 }).body).toBe('Det er lagt ut en ny nyhet.');
  });

  it('cuts a very long title', () => {
    expect(render('club_news', 'nb', { title: 'x'.repeat(500) }).body.length).toBe(120);
  });

  it('never has room for a name or a message in any text', () => {
    for (const config of Object.values(KINDS)) {
      for (const { title, body } of Object.values(config.texts)) {
        expect(`${title} ${body}`).not.toMatch(/[{}@]/);
      }
    }
  });
});

describe('isEnabled', () => {
  it('uses the default when nothing is chosen', () => {
    expect(isEnabled('admin_new_member', {})).toBe(true);
    expect(isEnabled('admin_new_member', null)).toBe(true);
  });
  it('obeys a choice, and ignores junk', () => {
    expect(isEnabled('admin_new_member', { admin_new_member: false })).toBe(false);
    expect(isEnabled('admin_new_member', { admin_new_member: 'no' })).toBe(true);
    expect(isEnabled('admin_new_member', [])).toBe(true);
  });
  it('always sends a test', () => {
    expect(isEnabled('test', { test: false })).toBe(true);
  });
  it('knows its kinds', () => {
    expect(isKnownKind('test')).toBe(true);
    expect(isKnownKind('toString')).toBe(false);
  });
});

describe('sendTime', () => {
  it('sends at once in the daytime (Oslo)', () => {
    const noon = new Date('2026-12-10T11:00:00Z'); // 12:00 in Oslo
    expect(sendTime('admin_new_member', noon)).toEqual(noon);
  });
  it('holds a night-time notification until 08:00 in Oslo', () => {
    const night = new Date('2026-12-10T22:30:00Z'); // 23:30 in Oslo
    expect(sendTime('admin_new_member', night).toISOString()).toBe('2026-12-11T07:00:00.000Z');
  });
  it('holds an early-morning one too', () => {
    const early = new Date('2026-12-11T05:10:00Z'); // 06:10 in Oslo
    expect(sendTime('admin_contact_message', early).toISOString()).toBe('2026-12-11T07:00:00.000Z');
  });
  it('does not hold a test', () => {
    const night = new Date('2026-12-10T22:30:00Z');
    expect(sendTime('test', night)).toEqual(night);
  });
  it('follows summer time', () => {
    const night = new Date('2026-07-10T21:30:00Z'); // 23:30 in Oslo
    expect(sendTime('admin_new_member', night).toISOString()).toBe('2026-07-11T06:00:00.000Z');
  });
});

describe('backoffMinutes', () => {
  it('doubles and stops at 16', () => {
    expect([1, 2, 3, 4, 5, 9].map(backoffMinutes)).toEqual([2, 4, 8, 16, 16, 16]);
  });
});

describe('isAllowedPushEndpoint', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/abc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ])('accepts %s', (url) => expect(isAllowedPushEndpoint(url)).toBe(true));

  it.each([
    'http://fcm.googleapis.com/x',
    'https://evil.example/fcm.googleapis.com',
    'https://fcm.googleapis.com.evil.example/x',
    'https://user:pw@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    'https://169.254.169.254/latest',
    'not a url',
    '',
    42,
  ])('refuses %s', (url) => expect(isAllowedPushEndpoint(url)).toBe(false));
});

describe('isBase64Url', () => {
  it('accepts push keys and refuses junk', () => {
    expect(isBase64Url('BNc-abc_123', 200)).toBe(true);
    expect(isBase64Url('has space', 200)).toBe(false);
    expect(isBase64Url('', 200)).toBe(false);
    expect(isBase64Url('a'.repeat(201), 200)).toBe(false);
  });
});

describe('allowedOrigin', () => {
  it('echoes only our own origins', () => {
    expect(allowedOrigin('https://mamf92.github.io')).toBe('https://mamf92.github.io');
    expect(allowedOrigin('https://stavangerbrettspillklubb.no')).toBe(
      'https://stavangerbrettspillklubb.no',
    );
    expect(allowedOrigin('https://evil.example')).toBeNull();
    expect(allowedOrigin(null)).toBeNull();
    expect(allowedOrigin('https://new.example', ['https://new.example'])).toBe(
      'https://new.example',
    );
  });
});
