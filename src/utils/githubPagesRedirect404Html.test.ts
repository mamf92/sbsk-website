import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { decodeGithubPagesRedirect } from './githubPagesRedirect';

// public/404.html carries a CSP that allow-lists its own inline redirect script by sha256 hash
// (see the comment in that file, and #22). Prettier is not allowed near it — a reformat changes
// the script's exact bytes and silently invalidates the hash, which the browser would then
// enforce by *blocking* the script: the one thing the fix depends on doing something. This test
// recomputes the hash from the file on disk so that mismatch fails CI instead of shipping quietly.

// public/404.html is hand-authored and always lowercase, but CodeQL's "bad HTML filtering
// regexp" check flags a `<script>` matcher that isn't case-insensitive regardless — the `i`
// flag costs nothing here and clears the finding.
const SCRIPT_TAG = /<script>([\s\S]*?)<\/script>/i;

function extractScript(html: string): string {
  const script = html.match(SCRIPT_TAG)?.[1];
  if (!script) throw new Error('no <script> found in public/404.html');
  return script;
}

describe('public/404.html', () => {
  const html = readFileSync(resolve(__dirname, '../../public/404.html'), 'utf8');

  it('is excluded from prettier, since its script must stay byte-for-byte stable', () => {
    const prettierIgnore = readFileSync(resolve(__dirname, '../../.prettierignore'), 'utf8');
    expect(prettierIgnore).toContain('public/404.html');
  });

  it('CSP script-src hash matches the actual inline script', () => {
    const script = extractScript(html);
    const actualHash = `sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}`;
    const declaredHash = html.match(/script-src 'sha256-[^']+'/)?.[0];

    expect(declaredHash).toBe(`script-src '${actualHash}'`);
  });

  // The script itself is deliberately not a module — it has to run with zero dependencies as a
  // static asset, unreachable from unit tests through an import. `vm.runInNewContext` executes
  // the real, shipped bytes against a stubbed `window.location`, so this pins actual behaviour
  // rather than a reimplementation that could drift from what ships.
  function runRedirectScript(
    pathname: string,
    search = '',
    hash = '',
    hostname = 'mamf92.github.io',
  ): string {
    const script = extractScript(html);
    let redirectedTo: string | undefined;
    runInNewContext(script, {
      window: {
        location: {
          protocol: 'https:',
          hostname,
          port: '',
          pathname,
          search,
          hash,
          replace: (url: string) => {
            redirectedTo = url;
          },
        },
      },
    });
    if (redirectedTo === undefined) throw new Error('script never called location.replace');
    return redirectedTo;
  }

  it.each([
    ['/sbsk-website/kalender', '', ''],
    ['/sbsk-website/arrangementer/123', '', ''],
    ['/sbsk-website/arrangementer/123', '?foo=bar', ''],
    ['/sbsk-website/om-oss', '', '#styret'],
    ['/sbsk-website/kontakt-oss', '?a=1&b=2', ''],
    ['/sbsk-website/v2/kalender', '', ''],
    ['/sbsk-website/v2/arrangementer/123', '?foo=bar', '#info'],
  ])(
    'round-trips %s (search=%s, hash=%s) through decodeGithubPagesRedirect',
    (pathname, search, hash) => {
      const redirectedTo = runRedirectScript(pathname, search, hash);
      const url = new URL(redirectedTo);

      expect(decodeGithubPagesRedirect(url.pathname, url.search, url.hash)).toBe(
        pathname + search + hash,
      );
    },
  );

  // v2 is its own build under /sbsk-website/v2/, but GitHub Pages only ever serves the root
  // 404.html. A deep link into v2 has to land on v2's own index.html, not the MVP's, or the MVP
  // router renders its 404 for "v2/kalender". Links into the old preview address, /redesign/,
  // go to the same page in /v2/.
  it.each([
    ['/sbsk-website/kalender', 'https://mamf92.github.io/sbsk-website/?/kalender'],
    ['/sbsk-website/v2/kalender', 'https://mamf92.github.io/sbsk-website/v2/?/kalender'],
    ['/sbsk-website/v2', 'https://mamf92.github.io/sbsk-website/v2/?/'],
    ['/sbsk-website/v2x', 'https://mamf92.github.io/sbsk-website/?/v2x'],
    ['/sbsk-website/redesign/kalender', 'https://mamf92.github.io/sbsk-website/v2/?/kalender'],
    ['/sbsk-website/redesign/', 'https://mamf92.github.io/sbsk-website/v2/?/'],
    ['/sbsk-website/redesign', 'https://mamf92.github.io/sbsk-website/v2/?/'],
    ['/sbsk-website/redesignet', 'https://mamf92.github.io/sbsk-website/?/redesignet'],
    ['/sbsk-website/om-oss/redesign', 'https://mamf92.github.io/sbsk-website/?/om-oss/redesign'],
  ])('sends %s to the index.html of the build that owns it', (pathname, expected) => {
    expect(runRedirectScript(pathname)).toBe(expected);
  });

  // On the club's own domain (docs/LAUNCH_DOMAIN.md) the site is served from the root, so no
  // repository segment is kept; v2 is still one segment deep.
  it.each([
    ['/kalender', 'https://stavangerbrettspillklubb.no/?/kalender'],
    ['/arrangementer/123', 'https://stavangerbrettspillklubb.no/?/arrangementer/123'],
    ['/v2/kalender', 'https://stavangerbrettspillklubb.no/v2/?/kalender'],
    ['/v2', 'https://stavangerbrettspillklubb.no/v2/?/'],
    ['/redesign/kalender', 'https://stavangerbrettspillklubb.no/v2/?/kalender'],
    ['/redesign', 'https://stavangerbrettspillklubb.no/v2/?/'],
    ['/redesignet', 'https://stavangerbrettspillklubb.no/?/redesignet'],
  ])(
    'on the custom domain, sends %s to the index.html of the build that owns it',
    (pathname, expected) => {
      expect(runRedirectScript(pathname, '', '', 'stavangerbrettspillklubb.no')).toBe(expected);
    },
  );

  it('round-trips a custom-domain deep link through decodeGithubPagesRedirect', () => {
    const url = new URL(
      runRedirectScript('/arrangementer/123', '?a=1&b=2', '#info', 'stavangerbrettspillklubb.no'),
    );
    expect(decodeGithubPagesRedirect(url.pathname, url.search, url.hash)).toBe(
      '/arrangementer/123?a=1&b=2#info',
    );
  });
});
