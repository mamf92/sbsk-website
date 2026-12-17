import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminGameTablesPanel } from './AdminGameTablesPanel';
import type { AdminFloorTable } from '../../../supabase/queryHelpers/gameTables';

vi.mock('../../../supabase/client', () => ({ supabase: {} }));

const seat = (id: string, name: string) => ({
  supabase_id: id,
  name,
  surname: 'Nordmann',
  photo_url: '',
  me: false,
  hidden: false,
});

const FLOOR: AdminFloorTable[] = [
  {
    id: 't-catan',
    scope_id: '',
    kind: 'game',
    game_id: 'game-catan',
    game_title: 'Catan',
    seat_count: 2,
    me_seated: false,
    seats: [seat('u1', 'Kari'), seat('u2', 'Ola')],
  },
  {
    id: 't-open',
    scope_id: '',
    kind: 'open',
    game_id: null,
    game_title: null,
    seat_count: 1,
    me_seated: false,
    seats: [seat('u3', 'Jon')],
  },
];

describe('AdminGameTablesPanel', () => {
  it('lists every table with the names at it, «Åpen for alt» first', async () => {
    render(<AdminGameTablesPanel event={{ _id: 'e1' }} load={() => Promise.resolve(FLOOR)} />);
    const tables = await screen.findAllByRole('list', { name: /^Ved / });
    expect(tables.map((list) => list.getAttribute('aria-label'))).toEqual([
      'Ved Åpen for alt',
      'Ved Catan',
    ]);
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument();
    // «Åpen for alt» itself cannot be removed.
    expect(screen.queryByRole('button', { name: 'Fjern bordet Åpen for alt' })).toBeNull();
  });

  it('asks once more, then removes a table and reloads', async () => {
    const load = vi.fn().mockResolvedValueOnce(FLOOR).mockResolvedValueOnce([FLOOR[1]]);
    const removeTable = vi.fn().mockResolvedValue(undefined);
    render(<AdminGameTablesPanel event={{ _id: 'e1' }} load={load} removeTable={removeTable} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Fjern bordet Catan' }));
    expect(removeTable).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft: Fjern bordet Catan' }));
    expect(removeTable).toHaveBeenCalledWith('t-catan');
    await waitFor(() => expect(screen.queryByText('Kari Nordmann')).toBeNull());
  });

  it('removes one member from a table', async () => {
    const removeSeat = vi.fn().mockResolvedValue(undefined);
    render(
      <AdminGameTablesPanel
        event={{ _id: 'e1' }}
        load={() => Promise.resolve(FLOOR)}
        removeSeat={removeSeat}
      />,
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Fjern Ola Nordmann fra Catan' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Bekreft: Fjern Ola Nordmann fra Catan' }),
    );
    expect(removeSeat).toHaveBeenCalledWith('t-catan', 'u2');
  });

  it('groups a festival’s tables by day', async () => {
    const floor = [
      { ...FLOOR[0], scope_id: 'lor' },
      { ...FLOOR[1], scope_id: 'fre' },
    ];
    render(
      <AdminGameTablesPanel
        event={{
          _id: 'f1',
          days: [
            { _key: 'fre', date: '2027-01-29' },
            { _key: 'lor', date: '2027-01-30' },
          ],
        }}
        load={() => Promise.resolve(floor)}
      />,
    );
    const days = await screen.findAllByRole('heading', { level: 3 });
    expect(days.map((day) => day.textContent)).toEqual(['fredag 29. jan.', 'lørdag 30. jan.']);
  });

  it('says so when nobody sits at a table', async () => {
    render(<AdminGameTablesPanel event={{ _id: 'e1' }} load={() => Promise.resolve([])} />);
    expect(await screen.findByText('Ingen har satt seg ved et bord ennå.')).toBeInTheDocument();
  });
});
