import { supabase } from '../client';
import getImage from './getImage';

/**
 * Spillbordet (docs/plans/phase-7-spillbordet.md): the game tables on an event's floor.
 * Reads come from the `game_table_floor` view, which answers active members only and masks
 * members hidden from attendee lists. Every write is a database function; none of these tables
 * takes a direct insert.
 */

export interface FloorSeat {
  /** Null for a hidden member (unless it is you, or you are on the board). */
  supabase_id: string | null;
  name: string | null;
  surname: string | null;
  /** Signed, browser-loadable URL resolved on read; empty when there is no photo. */
  photo_url: string;
  me: boolean;
  hidden: boolean;
}

export interface FloorTable {
  id: string;
  kind: 'open' | 'game';
  /** The Sanity `game` _id; null for «Åpen for alt». */
  game_id: string | null;
  game_title: string | null;
  seat_count: number;
  me_seated: boolean;
  seats: FloorSeat[];
}

interface FloorRow extends Omit<FloorTable, 'seats'> {
  seats: (Omit<FloorSeat, 'photo_url'> & { photo_url: string | null })[];
}

/** The tables at one event (one festival day: `scopeId`), with their seats. */
export async function getFloor(eventId: string, scopeId = ''): Promise<FloorTable[]> {
  const { data, error } = await supabase
    .from('game_table_floor')
    .select('id, kind, game_id, game_title, seat_count, me_seated, seats')
    .eq('event_id', eventId)
    .eq('scope_id', scopeId);
  if (error) throw error;

  return Promise.all(
    ((data ?? []) as FloorRow[]).map(async (table) => ({
      ...table,
      seats: await Promise.all(
        table.seats.map(async (seat) => ({
          ...seat,
          photo_url: seat.photo_url ? ((await getImage(seat.photo_url)) ?? '') : '',
        })),
      ),
    })),
  );
}

/** «Foreslå et spill»: puts the game on the floor (or finds its table) and seats you there. */
export async function suggestGame(args: {
  eventId: string;
  scopeId?: string;
  gameId: string;
  gameTitle: string;
  signUp: boolean;
}): Promise<string> {
  const { data, error } = await supabase.rpc('game_table_suggest', {
    p_event_id: args.eventId,
    p_scope_id: args.scopeId ?? '',
    p_game_id: args.gameId,
    p_game_title: args.gameTitle.slice(0, 80),
    p_sign_up: args.signUp,
  });
  if (error) throw error;
  return data as string;
}

export async function joinTable(tableId: string, signUp: boolean): Promise<void> {
  const { error } = await supabase.rpc('game_table_join', {
    p_table_id: tableId,
    p_sign_up: signUp,
  });
  if (error) throw error;
}

/** «Åpen for alt», which the database makes on its first seat. */
export async function joinOpenTable(args: {
  eventId: string;
  scopeId?: string;
  signUp: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc('game_table_join_open', {
    p_event_id: args.eventId,
    p_scope_id: args.scopeId ?? '',
    p_sign_up: args.signUp,
  });
  if (error) throw error;
}

export async function leaveTable(tableId: string): Promise<void> {
  const { error } = await supabase.rpc('game_table_leave', { p_table_id: tableId });
  if (error) throw error;
}

/**
 * Calls `onChange` whenever the event's floor changes, through Realtime on
 * `game_floor_versions` (an event id and a number, nothing personal). `onStatus` reports
 * whether the socket is live, so the caller can poll when it is not. Returns an unsubscribe.
 */
export function subscribeToFloor(
  eventId: string,
  onChange: () => void,
  onStatus: (live: boolean) => void,
): () => void {
  const channel = supabase
    .channel(`game-floor:${eventId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'game_floor_versions',
        filter: `event_id=eq.${eventId}`,
      },
      onChange,
    )
    .subscribe((status) => onStatus(status === 'SUBSCRIBED'));
  return () => {
    void supabase.removeChannel(channel);
  };
}

/** The error codes the floor's functions raise, for the copy in `events.json`. */
export type FloorErrorCode = 'too_many_tables' | 'too_many_seats' | 'not_member' | 'unknown';

export function floorErrorCode(error: unknown): FloorErrorCode {
  const message = (error as { message?: string } | null)?.message ?? '';
  if (message.includes('too_many_tables')) return 'too_many_tables';
  if (message.includes('too_many_seats')) return 'too_many_seats';
  if (message.includes('not_member')) return 'not_member';
  return 'unknown';
}
