import { useCallback, useEffect, useMemo, useState } from 'react';
import { getGameOptions } from '../../../sanity/queryHelpers/games';
import { getAttendeeCounts } from '../../../supabase/queryHelpers/eventParticipants';
import type { FloorSeat, FloorTable } from '../../../supabase/queryHelpers/gameTables';
import { useGameFloor } from '../../../hooks/useGameFloor';
import { useEventsT } from '../../../i18n';
import { tableReadiness, type GameOption } from '../../../utils/gameSearch';
import { initials } from '../../../utils/initials';
import { SectionHeading } from '../../ui/SectionHeading';
import { GameSearch } from '../../ui/GameSearch';
import { GameTable, type GameTableSeat, type GameTableTone } from '../../ui/GameTable';
import { Alert } from '../../ui/Alert';
import { Segmented } from '../../ui/Segmented';

/**
 * Spillbordet (docs/plans/phase-7-spillbordet.md): the members' section at the bottom of an
 * event page. A search over the club's Brettspill list puts a game's table on the floor; the
 * always-present «Åpen for alt» comes first. Members sit at as many tables as they like.
 *
 * A festival has one floor per day (`days`, scope = the day's `_key`) and a day switcher.
 *
 * Rendered only for a signed-in member, and only before the event has ended. The database
 * answers active members only, so a signed-in non-member sees an empty floor and an error on
 * the first action.
 */
export function GameFloorSection({
  eventId,
  signUp,
  days,
  onSignUpChanged,
}: {
  /** The Sanity `_id` of the event or festival. */
  eventId: string;
  /** Sitting down also signs the member up for the event (not for Spond events). */
  signUp: boolean;
  /** A festival's days still to come, first the one to show; each has its own floor. */
  days?: { key: string; label: string }[];
  /** A seat signs the member up for the event: the hero's own sign-up state re-reads. */
  onSignUpChanged?: () => void;
}) {
  const t = useEventsT();
  const [dayKey, setDayKey] = useState(days?.[0]?.key ?? '');
  const scopeId = days?.some((day) => day.key === dayKey) ? dayKey : (days?.[0]?.key ?? '');
  const [games, setGames] = useState<GameOption[]>([]);
  const [coming, setComing] = useState<number | null>(null);
  const [announce, setAnnounce] = useState('');

  const refreshComing = useCallback(() => {
    // A festival's sign-ups are per day and elsewhere: no count for it.
    if (days) return;
    getAttendeeCounts([eventId])
      .then((counts) => setComing(counts[eventId] ?? 0))
      .catch(() => setComing(null));
  }, [eventId, days]);

  const floor = useGameFloor({
    eventId,
    scopeId,
    enabled: true,
    signUp,
    onChanged: () => {
      refreshComing();
      onSignUpChanged?.();
    },
  });

  useEffect(() => {
    let cancelled = false;
    getGameOptions()
      .then((list) => {
        if (!cancelled) setGames(list);
      })
      .catch((err) => console.error('Spillbordet: loading the game list failed:', err));
    refreshComing();
    return () => {
      cancelled = true;
    };
  }, [refreshComing]);

  const gamesById = useMemo(() => new Map(games.map((game) => [game._id, game])), [games]);
  const open = floor.tables.find((table) => table.kind === 'open') ?? null;
  const gameTables = floor.tables
    .filter((table) => table.kind === 'game')
    .sort(
      (a, b) =>
        b.seat_count - a.seat_count || (a.game_title ?? '').localeCompare(b.game_title ?? '', 'nb'),
    );
  const seatedByGame = Object.fromEntries(
    gameTables.map((table) => [table.game_id!, table.seat_count]),
  );
  const mine = floor.tables.filter((table) => table.me_seated);

  function toSeats(seats: FloorSeat[]): GameTableSeat[] {
    return seats.map((seat, index) => {
      const name = seat.hidden
        ? t('gameTables.hiddenMember')
        : [seat.name, seat.surname].filter(Boolean).join(' ') || t('gameTables.hiddenMember');
      return {
        key: seat.supabase_id ?? `hidden-${index}`,
        name: seat.me ? `${name} (${t('gameTables.you')})` : name,
        initials: seat.hidden ? '?' : initials(name),
        photo: seat.photo_url || undefined,
        me: seat.me,
      };
    });
  }

  function statusOf(table: FloorTable | null): { text: string; tone: GameTableTone } {
    if (!table || table.kind === 'open') {
      return { text: t('gameTables.openStatus'), tone: 'open' };
    }
    const game = gamesById.get(table.game_id!) ?? null;
    const readiness = tableReadiness(table.seat_count, game);
    const players = game?.players ?? '';
    switch (readiness.kind) {
      case 'missing':
        return {
          text: t('gameTables.missing', { count: readiness.missing, players }),
          tone: 'waiting',
        };
      case 'over':
        return {
          text: t('gameTables.over', { count: table.seat_count, max: readiness.max }),
          tone: 'over',
        };
      case 'ready':
        return { text: t('gameTables.ready', { players }), tone: 'ready' };
      default:
        return { text: '', tone: 'waiting' };
    }
  }

  function renderTable(table: FloorTable | null) {
    const title =
      !table || table.kind === 'open' ? t('gameTables.openTable') : (table.game_title ?? '');
    const image = table?.game_id ? gamesById.get(table.game_id)?.image : undefined;
    const status = statusOf(table);
    const seated = !!table?.me_seated;
    return (
      <GameTable
        key={table?.id ?? 'open'}
        title={title}
        open={!table || table.kind === 'open'}
        image={image}
        seats={toSeats(table?.seats ?? [])}
        status={status.text}
        tone={status.tone}
        seated={seated}
        busy={floor.busy === (table?.id ?? 'open')}
        actionText={seated ? t('gameTables.stand') : t('gameTables.sit')}
        actionLabel={
          seated
            ? t('gameTables.standLabel', { title })
            : t('gameTables.sitLabel', { title, status: status.text })
        }
        onToggle={() => {
          void floor.toggle(table);
          if (!seated) setAnnounce(t('gameTables.joined', { title }));
          else setAnnounce('');
        }}
      />
    );
  }

  return (
    <section id="spillbordet" aria-labelledby="spillbordet-heading" className="flex flex-col gap-4">
      <SectionHeading
        id="spillbordet-heading"
        title={t('gameTables.title')}
        kicker={t('gameTables.kicker')}
        action={coming ? t('gameTables.coming', { count: coming }) : undefined}
      />
      <p className="text-darkestblue/80 max-w-[70ch] dark:text-white/80">{t('gameTables.lede')}</p>
      {days && days.length > 1 && (
        <Segmented
          label={t('gameTables.dayLabel')}
          options={days.map((day) => ({ value: day.key, label: day.label }))}
          value={scopeId}
          onChange={(key) => {
            setDayKey(key);
            setAnnounce('');
          }}
          className="flex-wrap"
        />
      )}

      <GameSearch
        games={games}
        seatedByGame={seatedByGame}
        disabled={!!floor.busy}
        onPick={(game) => {
          const existing = gameTables.find((table) => table.game_id === game._id);
          void floor.suggest(game);
          setAnnounce(
            existing
              ? t('gameTables.joined', { title: game.title })
              : t('gameTables.picked', { title: game.title }),
          );
        }}
        labels={{
          label: t('gameTables.searchLabel'),
          placeholder: t('gameTables.placeholder'),
          details: (game) => t('gameTables.details', { players: game.players, time: game.time }),
          onFloor: (count) => t('gameTables.onFloor', { count }),
          newTable: t('gameTables.newTable'),
          sit: t('gameTables.sit'),
          noMatch: t('gameTables.noMatch'),
          hint: t('gameTables.hint'),
        }}
      />

      <p role="status" className="sr-only">
        {floor.error ? '' : announce}
      </p>
      {floor.error && <Alert tone="error">{t(`gameTables.errors.${floor.error}`)}</Alert>}
      {floor.loadFailed && <Alert tone="error">{t('gameTables.loadFailed')}</Alert>}

      <div className="dot-pattern bg-darkblue -mx-4 px-2 pt-6 pb-5 sm:mx-0 sm:px-6 sm:pt-8">
        <ul
          aria-label={t('gameTables.title')}
          aria-busy={!floor.loaded}
          className="grid grid-cols-2 gap-x-1 gap-y-6 sm:grid-cols-3 lg:grid-cols-4"
        >
          {renderTable(open)}
          {gameTables.map((table) => renderTable(table))}
        </ul>
        <div className="mt-6 flex flex-col gap-2 border-t border-white/25 px-2 pt-4 text-sm text-white sm:flex-row sm:items-center sm:justify-between">
          {mine.length ? (
            <p className="flex flex-wrap items-center gap-2">
              <span>{t('gameTables.mine')}</span>
              {mine.map((table) => (
                <span
                  key={table.id}
                  className="bg-orange text-darkestblue font-heading px-2.5 py-1 text-xs font-bold"
                >
                  {table.kind === 'open' ? t('gameTables.openTable') : table.game_title}
                </span>
              ))}
            </p>
          ) : (
            <p>{t('gameTables.mineNone')}</p>
          )}
          <p className="text-white/80">
            {days ? t('gameTables.clearedDay') : t('gameTables.cleared')}
          </p>
        </div>
      </div>
    </section>
  );
}
