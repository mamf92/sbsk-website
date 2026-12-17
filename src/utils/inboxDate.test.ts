import { describe, expect, it } from 'vitest';
import { inboxDate, inboxDateTime } from './inboxDate';

const now = new Date('2026-12-01T13:00:00+01:00');

describe('inboxDate', () => {
  it('says «i dag» and «i går» with the time', () => {
    expect(inboxDate('2026-12-01T12:40:00+01:00', now)).toBe('i dag 12:40');
    expect(inboxDate('2026-11-30T09:10:00+01:00', now)).toBe('i går 09:10');
  });
  it('gives day and month this year, and the year before that', () => {
    expect(inboxDate('2026-11-28T10:00:00+01:00', now)).toMatch(/^28\. nov/);
    expect(inboxDate('2025-11-28T10:00:00+01:00', now)).toMatch(/2025/);
  });
  it('adds the time in the history line', () => {
    expect(inboxDateTime('2026-11-28T10:05:00+01:00', now)).toMatch(/^28\. nov.* 10:05$/);
    expect(inboxDateTime('2026-12-01T12:40:00+01:00', now)).toBe('i dag 12:40');
  });
});
