import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AddToCalendar } from './AddToCalendar';
import * as ics from '../../utils/ics';
import * as icsIndex from '../../utils/eventIcsIndex';

const event = {
  title: 'Spillkveld',
  start: new Date('2026-12-03T16:00:00Z'),
  end: new Date('2026-12-03T21:00:00Z'),
};

afterEach(() => vi.restoreAllMocks());

describe('AddToCalendar', () => {
  it('opens a menu of Apple, Google, Outlook and the file', async () => {
    render(<AddToCalendar event={event} filename="x.ics" label="Legg i kalenderen" />);
    const trigger = screen.getByRole('button', { name: 'Legg i kalenderen' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const names = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(names).toEqual(['Apple Kalender', 'Google Kalender', 'Outlook', 'Last ned .ics-fil']);
    expect(screen.getByRole('menuitem', { name: 'Google Kalender' })).toHaveAttribute(
      'href',
      expect.stringContaining('https://calendar.google.com/calendar/render?'),
    );
    expect(screen.getByRole('menuitem', { name: 'Outlook' })).toHaveAttribute('target', '_blank');
  });

  it('hands the file to Apple Calendar', async () => {
    const spy = vi.spyOn(ics, 'openInAppleCalendar').mockImplementation(() => {});
    render(<AddToCalendar event={event} filename="x.ics" label="Legg i kalenderen" />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Apple Kalender' }));
    expect(spy).toHaveBeenCalledWith(event, 'x.ics', undefined);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('gives Apple Calendar the prebuilt file when the build has one', async () => {
    vi.spyOn(icsIndex, 'loadEventIcsIndex').mockResolvedValue(
      new Map([['abc', '2026-12-03T16:00:00.000Z/2026-12-03T21:00:00.000Z']]),
    );
    const spy = vi.spyOn(ics, 'openInAppleCalendar').mockImplementation(() => {});
    const withId = { ...event, uid: 'abc' };
    render(<AddToCalendar event={withId} filename="x.ics" label="Legg i kalenderen" />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Apple Kalender' }));
    expect(spy).toHaveBeenCalledWith(withId, 'x.ics', expect.stringMatching(/\/ics\/abc\.ics$/));
  });

  it('makes the file in the page when the prebuilt one has other times', async () => {
    vi.spyOn(icsIndex, 'loadEventIcsIndex').mockResolvedValue(
      new Map([['abc', '2026-12-03T17:00:00.000Z/2026-12-03T21:00:00.000Z']]),
    );
    const spy = vi.spyOn(ics, 'openInAppleCalendar').mockImplementation(() => {});
    const withId = { ...event, uid: 'abc' };
    render(<AddToCalendar event={withId} filename="x.ics" label="Legg i kalenderen" />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Apple Kalender' }));
    expect(spy).toHaveBeenCalledWith(withId, 'x.ics', undefined);
  });

  it('sends Google to the app first on Android, with the web page as fallback', async () => {
    vi.spyOn(ics, 'isAndroidBrowser').mockReturnValue(true);
    render(<AddToCalendar event={event} filename="x.ics" label="Legg i kalenderen" />);
    await userEvent.click(screen.getByRole('button'));
    const link = screen.getByRole('menuitem', { name: 'Google Kalender' });
    const href = link.getAttribute('href')!;
    expect(href).toMatch(/^intent:\/\/calendar\.google\.com\/calendar\/render\?/);
    expect(href).toContain('package=com.google.android.calendar');
    expect(href).toContain(
      `S.browser_fallback_url=${encodeURIComponent('https://calendar.google.com/calendar/render?')}`,
    );
    expect(link).not.toHaveAttribute('target');
  });

  it('offers only the file choices for a whole programme', async () => {
    render(<AddToCalendar event={[event, event]} filename="x.ics" label="Program" />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual([
      'Apple Kalender',
      'Last ned .ics-fil',
    ]);
  });

  it('gives Google and Outlook the whole range for a programme, and says so', async () => {
    const span = {
      ...event,
      title: 'Festival',
      allDayDate: '2027-01-29',
      allDayEndDate: '2027-01-31',
    };
    render(<AddToCalendar event={[event, event]} span={span} filename="x.ics" label="Program" />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getAllByRole('menuitem').map((i) => i.firstChild?.textContent)).toEqual([
      'Apple Kalender',
      'Google Kalender',
      'Outlook',
      'Last ned .ics-fil',
    ]);
    expect(screen.getAllByText('Hele arrangementet som én oppføring')).toHaveLength(2);
    const href = screen.getByRole('menuitem', { name: /Google Kalender/ }).getAttribute('href')!;
    expect(new URL(href).searchParams.get('dates')).toBe('20270129/20270201');
  });

  it('moves with the arrow keys and closes on Escape, returning focus to the trigger', async () => {
    render(<AddToCalendar event={event} filename="x.ics" label="Legg i kalenderen" />);
    const trigger = screen.getByRole('button');
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Apple Kalender' })).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Google Kalender' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('moves focus into the menu when opened with Enter', async () => {
    render(<AddToCalendar event={event} filename="x.ics" label="Legg i kalenderen" />);
    screen.getByRole('button').focus();
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Apple Kalender' })).toHaveFocus(),
    );
  });

  it('keeps the accessible name of an icon-only trigger', () => {
    render(
      <AddToCalendar
        iconOnly
        event={event}
        filename="x.ics"
        label="Legg til"
        ariaLabel="Legg til Spillkveld"
      />,
    );
    expect(screen.getByRole('button', { name: 'Legg til Spillkveld' })).toBeInTheDocument();
  });
});
