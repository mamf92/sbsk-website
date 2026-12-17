import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const getFloor = vi.fn();
vi.mock('../supabase/queryHelpers/gameTables', () => ({
  getFloor: (eventId: string, scopeId: string) => getFloor(eventId, scopeId),
  subscribeToFloor: () => () => {},
  floorErrorCode: () => 'unknown',
  joinOpenTable: vi.fn(),
  joinTable: vi.fn(),
  leaveTable: vi.fn(),
  suggestGame: vi.fn(),
}));

const { useGameFloor } = await import('./useGameFloor');

const table = (id: string) => ({
  id,
  kind: 'game',
  game_id: id,
  game_title: id,
  seat_count: 1,
  me_seated: false,
  seats: [],
});

describe('useGameFloor', () => {
  it('ignores a late answer for the day the member switched away from', async () => {
    let answerFriday: (tables: unknown[]) => void = () => {};
    getFloor.mockImplementation((_event: string, scope: string) =>
      scope === 'fre'
        ? new Promise((resolve) => (answerFriday = resolve))
        : Promise.resolve([table('saturday')]),
    );
    const { result, rerender } = renderHook(
      ({ scopeId }) => useGameFloor({ eventId: 'f1', scopeId, enabled: true, signUp: false }),
      { initialProps: { scopeId: 'fre' } },
    );
    rerender({ scopeId: 'lor' });
    await waitFor(() => expect(result.current.tables.map((t) => t.id)).toEqual(['saturday']));

    await act(async () => answerFriday([table('friday')]));
    expect(result.current.tables.map((t) => t.id)).toEqual(['saturday']);
  });
});
