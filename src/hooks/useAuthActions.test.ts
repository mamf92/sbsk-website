import { describe, expect, it } from 'vitest';
import { destinationAfterSignIn } from './useAuthActions';

describe('destinationAfterSignIn', () => {
  it('sends members to Min side and admins to Styreportal', () => {
    expect(destinationAfterSignIn({ isAdmin: false, needsOnboarding: false })).toBe(
      '/medlemsportal',
    );
    expect(destinationAfterSignIn({ isAdmin: true, needsOnboarding: false })).toBe('/styreportal');
  });

  it('follows a safe next path and ignores an unsafe one', () => {
    const member = { isAdmin: false, needsOnboarding: false };
    expect(destinationAfterSignIn(member, '/kalender')).toBe('/kalender');
    expect(destinationAfterSignIn(member, '//evil.example')).toBe('/medlemsportal');
  });

  it('puts first-time setup first and keeps where to go afterwards', () => {
    expect(destinationAfterSignIn({ isAdmin: false, needsOnboarding: true }, '/kalender')).toBe(
      '/lag-medlemsprofil?neste=%2Fkalender',
    );
  });

  it('sends a sign-in that owes an authenticator code to /to-faktor, keeping the next page', () => {
    const owes = { isAdmin: false, needsOnboarding: false, needsSecondFactor: true };
    expect(destinationAfterSignIn(owes)).toBe('/to-faktor?neste=%2Fstyreportal');
    expect(destinationAfterSignIn(owes, '/medlemsportal')).toBe(
      '/to-faktor?neste=%2Fmedlemsportal',
    );
    expect(destinationAfterSignIn(owes, '//evil.example')).toBe('/to-faktor?neste=%2Fstyreportal');
  });
});
