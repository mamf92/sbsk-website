import { afterEach, describe, expect, it, vi } from 'vitest';

describe('internalLinks — root basename (test env default)', () => {
  it('recognizes the real site origin, without a www subdomain', async () => {
    const { isInternalLink } = await import('./internalLinks');
    expect(isInternalLink('https://mamf92.github.io/sbsk-website/kalender')).toBe(true);
    expect(isInternalLink('https://www.mamf92.github.io/sbsk-website/kalender')).toBe(false);
    expect(isInternalLink('https://example.com')).toBe(false);
  });

  // Hero links let an editor type a bare path rather than pasting the deployed URL (#255).
  it('recognizes a root-relative path, but not a protocol-relative one', async () => {
    const { isInternalLink } = await import('./internalLinks');
    expect(isInternalLink('/kalender')).toBe(true);
    expect(isInternalLink('/våre-partnere')).toBe(true);
    // `//evil.com` also starts with a slash. Handing it to navigate() would route an off-site
    // destination through the app.
    expect(isInternalLink('//evil.com')).toBe(false);
    expect(isInternalLink('kalender')).toBe(false);
  });

  it('passes a root-relative path through untouched', async () => {
    const { internalLinkPath } = await import('./internalLinks');
    expect(internalLinkPath('/kalender')).toBe('/kalender');
  });

  // After the move to the club's domain the build's base is `/`, but links pasted before it
  // still carry the old address and its repository path.
  it('strips the repository path from an old GitHub Pages URL', async () => {
    const { internalLinkPath } = await import('./internalLinks');
    expect(internalLinkPath('https://mamf92.github.io/sbsk-website/kalender')).toBe('/kalender');
    expect(internalLinkPath('https://mamf92.github.io/sbsk-website')).toBe('/');
  });

  it("recognizes the club's domain, with and without www", async () => {
    const { isInternalLink, internalLinkPath } = await import('./internalLinks');
    expect(isInternalLink('https://stavangerbrettspillklubb.no/kalender')).toBe(true);
    expect(isInternalLink('https://www.stavangerbrettspillklubb.no/kalender')).toBe(true);
    expect(isInternalLink('https://stavangerbrettspillklubb.no')).toBe(true);
    expect(internalLinkPath('https://stavangerbrettspillklubb.no/kalender')).toBe('/kalender');
  });

  it('does not take a look-alike host or repository for the site', async () => {
    const { isInternalLink } = await import('./internalLinks');
    expect(isInternalLink('https://stavangerbrettspillklubb.no.evil.com/kalender')).toBe(false);
    expect(isInternalLink('https://mamf92.github.io/sbsk-website-evil/kalender')).toBe(false);
  });
});

describe('internalLinks — deployed basename (VITE_BASE=/sbsk-website/)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('strips the router basename so the result is safe to pass to navigate()', async () => {
    vi.stubEnv('VITE_BASE', '/sbsk-website/');
    vi.resetModules();
    const { internalLinkPath } = await import('./internalLinks');

    // The bug this pins (#22): passing the un-stripped pathname straight to `navigate()`
    // double-applies the basename react-router itself prepends, and the route fails to match.
    expect(internalLinkPath('https://mamf92.github.io/sbsk-website/kalender')).toBe('/kalender');
  });

  it('resolves the bare site root to "/", not an empty string', async () => {
    vi.stubEnv('VITE_BASE', '/sbsk-website/');
    vi.resetModules();
    const { internalLinkPath } = await import('./internalLinks');

    expect(internalLinkPath('https://mamf92.github.io/sbsk-website')).toBe('/');
    expect(internalLinkPath('https://mamf92.github.io/sbsk-website/')).toBe('/');
  });
});

describe('internalLinks — preview basename', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each([
    ['/sbsk-website/redesign/', 'https://mamf92.github.io/sbsk-website/redesign/kalender'],
    ['/redesign/', 'https://stavangerbrettspillklubb.no/redesign/kalender'],
    ['/redesign/', 'https://mamf92.github.io/sbsk-website/redesign/kalender'],
  ])('with base %s, strips the preview path from %s', async (base, url) => {
    vi.stubEnv('VITE_BASE', base);
    vi.resetModules();
    const { internalLinkPath } = await import('./internalLinks');
    expect(internalLinkPath(url)).toBe('/kalender');
  });
});
