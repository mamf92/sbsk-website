import { useCallback, useEffect, useState } from 'react';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Buttons';
import { SectionHeading } from '../../ui/SectionHeading';
import type { AdminEvent } from '../../../sanity/queryHelpers/admin-events';
import {
  adminRemoveSeat,
  adminRemoveTable,
  getFloorForAdmin,
  type AdminFloorTable,
} from '../../../supabase/queryHelpers/gameTables';
import { festivalDate } from '../../../utils/festival';

type Pending = { kind: 'table'; tableId: string } | { kind: 'seat'; tableId: string; id: string };

const dayFormat = new Intl.DateTimeFormat('nb-NO', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Oslo',
});

/**
 * Spillbordet for the board, under door check-in (docs/plans/phase-7-spillbordet.md, T3): every
 * table with the names at it, hidden members included. The board can take a game table off the
 * floor or a member off a table; each removal asks once more, and the database audits it.
 * «Åpen for alt» cannot be removed, only the members at it.
 */
export function AdminGameTablesPanel({
  event,
  load = getFloorForAdmin,
  removeTable = adminRemoveTable,
  removeSeat = adminRemoveSeat,
}: {
  event: Pick<AdminEvent, '_id' | 'days'>;
  /** For tests; the real calls otherwise. */
  load?: typeof getFloorForAdmin;
  removeTable?: typeof adminRemoveTable;
  removeSeat?: typeof adminRemoveSeat;
}) {
  const [tables, setTables] = useState<AdminFloorTable[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setTables(await load(event._id));
      setFailed(false);
    } catch (err) {
      console.error('Spillbordet (styret): loading the tables failed:', err);
      setFailed(true);
    }
  }, [event._id, load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function confirm(pending: Pending) {
    setBusy(true);
    setError(null);
    try {
      if (pending.kind === 'table') await removeTable(pending.tableId);
      else await removeSeat(pending.tableId, pending.id);
    } catch (err) {
      console.error('Spillbordet (styret): removal failed:', err);
      setError('Fjerningen gikk ikke. Prøv igjen.');
    } finally {
      setConfirming(null);
      await refresh();
      setBusy(false);
    }
  }

  const same = (a: Pending | null, b: Pending) =>
    !!a &&
    a.kind === b.kind &&
    a.tableId === b.tableId &&
    (a.kind === 'table' || (b.kind === 'seat' && a.id === b.id));

  function removeControls(pending: Pending, label: string, name: string) {
    if (same(confirming, pending)) {
      return (
        <span className="flex flex-none gap-2">
          <Button
            variant="danger"
            size="sm"
            disabled={busy}
            aria-label={`Bekreft: ${label}`}
            onClick={() => void confirm(pending)}
          >
            Fjern
          </Button>
          <Button variant="tertiary" size="sm" disabled={busy} onClick={() => setConfirming(null)}>
            Avbryt
          </Button>
        </span>
      );
    }
    return (
      <Button
        variant="tertiary"
        size="sm"
        disabled={busy}
        aria-label={label}
        onClick={() => setConfirming(pending)}
        className="flex-none"
      >
        {name}
      </Button>
    );
  }

  // A festival lists its days in order; an event has one floor (scope '').
  const scopes = event.days?.length
    ? event.days.map((day) => ({
        key: day._key,
        label: dayFormat.format(festivalDate(day.date)),
      }))
    : [{ key: '', label: '' }];

  return (
    <section aria-labelledby="spillbordet-styret" className="flex flex-col gap-3">
      <SectionHeading
        id="spillbordet-styret"
        title="Spillbordet"
        kicker="Bordene medlemmene har satt opp"
      />
      {failed && <Alert>Vi fikk ikke hentet bordene. Last siden på nytt.</Alert>}
      {error && <Alert>{error}</Alert>}
      {tables && tables.length === 0 && (
        <p className="font-body">Ingen har satt seg ved et bord ennå.</p>
      )}
      {tables &&
        scopes.map((scope) => {
          const here = tables
            .filter((table) => table.scope_id === scope.key)
            .sort((a, b) => (a.kind === 'open' ? -1 : b.kind === 'open' ? 1 : 0));
          if (!here.length) return null;
          return (
            <div key={scope.key} className="flex flex-col gap-2">
              {scope.label && (
                <h3 className="font-heading text-h4 font-bold capitalize">{scope.label}</h3>
              )}
              <ul className="flex flex-col border-t border-black/15 dark:border-white/20">
                {here.map((table) => {
                  const title = table.kind === 'open' ? 'Åpen for alt' : (table.game_title ?? '');
                  return (
                    <li
                      key={table.id}
                      className="font-body flex flex-col gap-2 border-b border-black/15 py-3 dark:border-white/20"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading font-bold">
                          {title}{' '}
                          <span className="font-body font-normal">· {table.seat_count}</span>
                        </p>
                        {table.kind === 'game' &&
                          removeControls(
                            { kind: 'table', tableId: table.id },
                            `Fjern bordet ${title}`,
                            'Fjern bord',
                          )}
                      </div>
                      <ul aria-label={`Ved ${title}`} className="flex flex-col gap-1">
                        {table.seats.map((seat, index) => {
                          const name =
                            [seat.name, seat.surname].filter(Boolean).join(' ') || 'Et medlem';
                          return (
                            <li
                              key={seat.supabase_id ?? `skjult-${index}`}
                              className="flex flex-wrap items-center justify-between gap-2 text-sm"
                            >
                              <span className="capitalize">{name}</span>
                              {seat.supabase_id &&
                                removeControls(
                                  { kind: 'seat', tableId: table.id, id: seat.supabase_id },
                                  `Fjern ${name} fra ${title}`,
                                  'Fjern',
                                )}
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
    </section>
  );
}
