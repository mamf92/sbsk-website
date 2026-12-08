import { beforeEach, describe, expect, it, vi } from 'vitest';

const getUser = vi.fn();
const getProfile = vi.fn();
const getAssurance = vi.fn();

vi.mock('../supabase/client', () => ({
  supabase: { auth: { getUser: () => getUser() } },
}));
vi.mock('../supabase/queryHelpers/getProfile', () => ({
  getProfile: (id: string) => getProfile(id),
}));
vi.mock('../supabase/queryHelpers/mfa', () => ({ getAssurance: () => getAssurance() }));
vi.mock('../supabase/queryHelpers/isBoardAdmin', () => ({ isBoardAdmin: vi.fn() }));

const { onboardingLoader } = await import('./onboarding-loader');

const args = (url: string) =>
  ({ request: new Request(url), params: {} }) as Parameters<typeof onboardingLoader>[0];

beforeEach(() => {
  getUser.mockReset().mockResolvedValue({ data: { user: { id: 'auth-user-1' } } });
  getProfile.mockReset();
  getAssurance.mockReset();
});

describe('onboardingLoader', () => {
  it('asks for the authenticator code first, and comes back to the same URL with its neste', async () => {
    getAssurance.mockResolvedValue({ currentLevel: 'aal1', nextLevel: 'aal2' });

    const thrown = await onboardingLoader(
      args('http://localhost/lag-medlemsprofil?neste=%2Fmedlemsportal%2Fmedlemskort'),
    ).catch((error: unknown) => error);

    expect((thrown as Response).headers.get('Location')).toBe(
      '/to-faktor?neste=' +
        encodeURIComponent('/lag-medlemsprofil?neste=%2Fmedlemsportal%2Fmedlemskort'),
    );
    expect(getProfile).not.toHaveBeenCalled();
  });

  it('shows the signed-out form without asking anything else', async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    await expect(onboardingLoader(args('http://localhost/lag-medlemsprofil'))).resolves.toEqual({
      profile: null,
    });
    expect(getAssurance).not.toHaveBeenCalled();
  });
});
