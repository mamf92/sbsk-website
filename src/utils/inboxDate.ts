const time = new Intl.DateTimeFormat('nb-NO', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Oslo',
});
const dayMonth = new Intl.DateTimeFormat('nb-NO', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Oslo',
});
const dayMonthYear = new Intl.DateTimeFormat('nb-NO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Europe/Oslo',
});
const osloDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo' });

/** The calendar day in Oslo, as yyyy-mm-dd, so «i dag» follows the club's clock. */
function dayKey(date: Date): string {
  return osloDay.format(date);
}

/**
 * A message's date in the inbox list: «i dag 12:40», «i går 09:10», «28. nov.», and the year
 * only when it is not this year.
 */
export function inboxDate(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
  const key = dayKey(date);
  if (key === today) return `i dag ${time.format(date)}`;
  if (key === yesterday) return `i går ${time.format(date)}`;
  return key.slice(0, 4) === today.slice(0, 4) ? dayMonth.format(date) : dayMonthYear.format(date);
}

/** A point in the history line: «1. des. 12:40», or «i dag 12:40». */
export function inboxDateTime(iso: string, now = new Date()): string {
  const short = inboxDate(iso, now);
  return short.startsWith('i ') ? short : `${short} ${time.format(new Date(iso))}`;
}
