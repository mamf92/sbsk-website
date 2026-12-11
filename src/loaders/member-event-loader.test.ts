import { describe, expect, it, vi } from 'vitest';

const fetch = vi.fn();
const requireMember = vi.fn();
vi.mock('../sanity/client', () => ({ client: { fetch: (...args: unknown[]) => fetch(...args) } }));
vi.mock('./requireMember', () => ({ requireMember: (next: string) => requireMember(next) }));

const { memberEventLoader } = await import('./member-event-loader');

const args = (id?: string) =>
  ({ params: { id }, request: new Request('http://x/') }) as unknown as Parameters<
    typeof memberEventLoader
  >[0];

async function thrown(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error as Response;
  }
  throw new Error('expected a throw');
}

describe('memberEventLoader', () => {
  it('asks for a signed-in member, sending them back to this page', async () => {
    requireMember.mockResolvedValue({});
    fetch.mockResolvedValue({ event: { _id: 'e1', title: 'Spillkveld' }, festival: null });
    const data = await memberEventLoader(args('spillkveld'));
    expect(requireMember).toHaveBeenCalledWith('/medlemsportal/arrangementer/spillkveld');
    expect(data).toEqual({ event: { _id: 'e1', title: 'Spillkveld' } });
  });

  it('stops at the member gate before reading Sanity', async () => {
    fetch.mockClear();
    requireMember.mockRejectedValue(new Response(null, { status: 302 }));
    const error = await thrown(memberEventLoader(args('spillkveld')));
    expect(error.status).toBe(302);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends a festival to its public page', async () => {
    requireMember.mockResolvedValue({});
    fetch.mockResolvedValue({ event: null, festival: { _id: 'f' } });
    const error = await thrown(memberEventLoader(args('bgm')));
    expect(error.status).toBe(302);
    expect(error.headers.get('Location')).toBe('/arrangementer/bgm');
  });

  it('answers 404 for an unknown slug', async () => {
    requireMember.mockResolvedValue({});
    fetch.mockResolvedValue({ event: null, festival: null });
    const error = await thrown(memberEventLoader(args('nope')));
    expect(error.status).toBe(404);
  });
});
