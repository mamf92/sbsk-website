import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventScheduleCard } from './EventScheduleCard';
import * as ics from '../../utils/ics';

describe('EventScheduleCard', () => {
  const ics_event = {
    title: 'Dag 1 av BGM',
    start: new Date('2026-01-23T17:00:00Z'),
    end: new Date('2026-01-23T23:45:00Z'),
    location: 'Tasta bydelshus, Stavanger',
  };

  it('renders the date, title, meta and optional description', () => {
    render(
      <EventScheduleCard
        day="23."
        month="JAN"
        title="Dag 1 av BGM"
        meta="Torsdag 23. januar 2026 · 17:00–23:45"
        description="Kveldens hovedøkt."
        ics={ics_event}
        addLabel="Legg til Dag 1 av BGM i kalenderen"
      />,
    );

    expect(screen.getByText('23.')).toBeInTheDocument();
    expect(screen.getByText('JAN')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dag 1 av BGM' })).toBeInTheDocument();
    expect(screen.getByText('Torsdag 23. januar 2026 · 17:00–23:45')).toBeInTheDocument();
    expect(screen.getByText('Kveldens hovedøkt.')).toBeInTheDocument();
  });

  it('omits the description when none is given', () => {
    render(
      <EventScheduleCard
        day="23."
        month="JAN"
        title="Dag 1"
        meta="17:00"
        ics={ics_event}
        addLabel="Legg til Dag 1 av BGM i kalenderen"
      />,
    );
    expect(screen.queryByText('Kveldens hovedøkt.')).not.toBeInTheDocument();
  });

  it('offers the calendar choices, and downloads the file from the last one', async () => {
    const downloadIcsSpy = vi.spyOn(ics, 'downloadIcs').mockImplementation(() => {});

    render(
      <EventScheduleCard
        day="23."
        month="JAN"
        title="Dag 1 av BGM"
        meta="17:00"
        ics={ics_event}
        addLabel="Legg til Dag 1 av BGM i kalenderen"
      />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Legg til Dag 1 av BGM i kalenderen' }),
    );

    await userEvent.click(screen.getByRole('menuitem', { name: /ics/ }));

    expect(downloadIcsSpy).toHaveBeenCalledWith(ics_event, 'Dag 1 av BGM.ics', undefined);
    downloadIcsSpy.mockRestore();
  });

  it('marks only the content with its own language, not the date block or the button', () => {
    render(
      <EventScheduleCard
        day="23"
        month="JAN"
        title="Dag 1"
        meta="Fri 17:00–23:45"
        ics={ics_event}
        addLabel="Add Dag 1 to your calendar"
        lang="nb"
      />,
    );
    expect(screen.getByRole('heading', { name: 'Dag 1' })).toHaveAttribute('lang', 'nb');
    expect(screen.getByText('JAN').closest('[lang]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Add Dag 1 to your calendar' })).not.toHaveAttribute(
      'lang',
    );
  });

  it('renders extra content under the title, and the lg size changes the date block', () => {
    const props = {
      day: '28.',
      month: 'JAN',
      title: 'Dag 1',
      meta: 'Torsdag 28. januar',
      ics: ics_event,
      addLabel: 'Legg til Dag 1 i kalenderen',
    };
    const { rerender } = render(
      <EventScheduleCard {...props}>
        <a href="#program">Se programmet</a>
      </EventScheduleCard>,
    );
    expect(screen.getByRole('link', { name: 'Se programmet' })).toBeInTheDocument();
    const md = screen.getByText('28.').className;
    rerender(<EventScheduleCard {...props} size="lg" />);
    expect(screen.getByText('28.').className).not.toBe(md);
  });
});
