import { useCallback, useEffect, useRef, useState } from 'react';
import {
  floorErrorCode,
  getFloor,
  joinOpenTable,
  joinTable,
  leaveTable,
  subscribeToFloor,
  suggestGame,
  type FloorErrorCode,
  type FloorTable,
} from '../supabase/queryHelpers/gameTables';
import type { GameOption } from '../utils/gameSearch';

/** Polling interval while the Realtime socket is not live and the tab is visible. */
export const FLOOR_POLL_MS = 20_000;

/**
 * Spillbordet's state for one event: the tables, what is in flight, and the last error. Every
 * action goes to the database and then re-reads the floor, so what the member sees is always
 * what the view says (masking included). Other members' changes arrive through Realtime, or by
 * polling every 20 seconds when the socket is down.
 */
export function useGameFloor({
  eventId,
  scopeId = '',
  enabled,
  signUp,
  onChanged,
}: {
  eventId: string;
  /** A festival day's `_key`; empty for an ordinary event. */
  scopeId?: string;
  enabled: boolean;
  /** Sitting down also signs the member up for the event (not for Spond events). */
  signUp: boolean;
  /** After each own action, e.g. to refresh the attendee count. */
  onChanged?: () => void;
}) {
  const [tables, setTables] = useState<FloorTable[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<FloorErrorCode | null>(null);
  const [live, setLive] = useState(false);
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  // The floor being shown. A read for another event or day (one still in flight when the
  // member switched days) must not replace it.
  const currentRef = useRef(`${eventId}/${scopeId}`);
  currentRef.current = `${eventId}/${scopeId}`;

  const refresh = useCallback(async () => {
    const key = `${eventId}/${scopeId}`;
    try {
      const next = await getFloor(eventId, scopeId);
      if (currentRef.current !== key) return;
      setTables(next);
      setLoadFailed(false);
    } catch (err) {
      if (currentRef.current !== key) return;
      console.error('Spillbordet: loading the floor failed:', err);
      setLoadFailed(true);
    } finally {
      if (currentRef.current === key) setLoaded(true);
    }
  }, [eventId, scopeId]);

  useEffect(() => {
    if (!enabled) return;
    // Another day's tables must not show while this day's load.
    setTables([]);
    setLoaded(false);
    void refresh();
    // Re-read on every (re)connect: changes made while the socket was down never arrive.
    const unsubscribe = subscribeToFloor(
      eventId,
      () => void refresh(),
      (isLive) => {
        setLive(isLive);
        if (isLive) void refresh();
      },
    );
    return unsubscribe;
  }, [enabled, eventId, refresh]);

  useEffect(() => {
    if (!enabled || live) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, FLOOR_POLL_MS);
    return () => window.clearInterval(timer);
  }, [enabled, live, refresh]);

  async function run(key: string, action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(key);
    setError(null);
    try {
      await action();
      onChangedRef.current?.();
    } catch (err) {
      console.error('Spillbordet: action failed:', err);
      setError(floorErrorCode(err));
    } finally {
      await refresh();
      setBusy(null);
    }
  }

  return {
    tables,
    loaded,
    loadFailed,
    busy,
    error,
    /** «Sett deg» / «Reis deg» at a table already on the floor (or «Åpen for alt», id null). */
    toggle: (table: FloorTable | null) =>
      run(table?.id ?? 'open', () =>
        !table
          ? joinOpenTable({ eventId, scopeId, signUp })
          : table.me_seated
            ? leaveTable(table.id)
            : table.kind === 'open'
              ? joinOpenTable({ eventId, scopeId, signUp })
              : joinTable(table.id, signUp),
      ),
    /** Picking a game in the search: its table goes on the floor and you sit at it. */
    suggest: (game: GameOption) =>
      run(`game:${game._id}`, () =>
        suggestGame({ eventId, scopeId, gameId: game._id, gameTitle: game.title, signUp }),
      ),
  };
}
