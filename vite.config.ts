import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import svgr from 'vite-plugin-svgr';
import { VitePWA } from 'vite-plugin-pwa';
import { buildContentSecurityPolicy, type CspOptions } from './src/security/csp.ts';
import { resolveFeatures } from './src/config/features.ts';
import { calendarLoader } from './src/loaders/calendar-loader.ts';
import {
  CALENDAR_FEED_FILE,
  buildCalendarFeed,
  buildEventIcsFiles,
} from './src/utils/calendarFeed.ts';
import { EVENT_ICS_INDEX } from './src/utils/eventIcsFiles.ts';

// GitHub Pages cannot set response headers, so the Content-Security-Policy has to ride in the
// HTML. It is injected here rather than written into index.html by hand because it depends on
// the Supabase URL, which differs between production, CI and the e2e suite. See src/security/csp.ts
// for what each directive buys and why the Studio forces a couple of them open.
function contentSecurityPolicy(options: CspOptions): Plugin {
  return {
    name: 'sbsk-csp',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => ({
        html,
        // A meta policy only governs what comes after it, so it has to be first in <head>.
        tags: [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: buildContentSecurityPolicy(options),
            },
            injectTo: 'head-prepend',
          },
        ],
      }),
    },
  };
}

// `kalender.ics`, the calendar subscription feed, written into each build from Sanity. The site
// is static, so the feed is only as fresh as the last build: `.github/workflows/nightly.yml`
// rebuilds and redeploys every night. A failed fetch must never fail a deploy, so the build then
// ships without a feed rather than an empty one (an empty feed would wipe subscribers' calendars).
function calendarFeed(siteUrl: string): Plugin {
  return {
    name: 'sbsk-calendar-feed',
    apply: 'build',
    async generateBundle() {
      try {
        const { events, eventsFailed, festivalsFailed } = await calendarLoader();
        if (eventsFailed || festivalsFailed || events.length === 0) {
          this.warn(`${CALENDAR_FEED_FILE} skipped: Sanity did not return the whole calendar`);
          return;
        }
        this.emitFile({
          type: 'asset',
          fileName: CALENDAR_FEED_FILE,
          source: buildCalendarFeed(events, siteUrl),
        });
        // One file per event, for «Apple Kalender» on iPhone (src/utils/eventIcsFiles.ts).
        const { files, index } = buildEventIcsFiles(events, siteUrl);
        for (const file of files) this.emitFile({ type: 'asset', ...file });
        this.emitFile({ type: 'asset', fileName: EVENT_ICS_INDEX, source: index });
      } catch (error) {
        this.warn(`${CALENDAR_FEED_FILE} skipped: ${String(error)}`);
      }
    },
  };
}

// The Studio is several MB of editor code for the board's editors. The service worker must not
// precache it (docs/plans/phase-5-pwa-notifications.md, decision 2), but its chunks have hashed
// names that say nothing about who uses them. So the graph decides: every chunk the Studio page
// reaches that nothing else in the app reaches is Studio-only. The names are pushed into the
// array the PWA plugin reads as `globIgnores`, which it only reads after the bundle is written.
function studioOnlyChunks(ignored: string[]): Plugin {
  return {
    name: 'sbsk-studio-only-chunks',
    apply: 'build',
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
      // Everything the rest of the app can load, not counting the lazy edge into the Studio page.
      const reach = (roots: string[], skip: Set<string>) => {
        const seen = new Set<string>();
        const visit = (name: string) => {
          const chunk = bundle[name];
          if (skip.has(name) || seen.has(name) || !chunk || chunk.type !== 'chunk') return;
          seen.add(name);
          [...chunk.imports, ...chunk.dynamicImports].forEach(visit);
        };
        roots.forEach(visit);
        return seen;
      };
      const studio = chunks.find((chunk) =>
        chunk.facadeModuleId?.endsWith('/src/pages/Studio.tsx'),
      );
      if (!studio) return;
      const app = reach(
        chunks.filter((chunk) => chunk.isEntry).map((chunk) => chunk.fileName),
        new Set([studio.fileName]),
      );
      // What the Studio loads that the app does not: stop at anything the app also uses.
      const studioOnly = reach([studio.fileName], app);
      ignored.length = 0;
      ignored.push(...NEVER_PRECACHED, ...studioOnly);
    },
  };
}

// A build without the installable app (the `app` flag) still answers at sw.js, with a worker that
// removes any app installed from this address earlier. See src/pwa/retired-sw.js.
function retiredServiceWorker(): Plugin {
  return {
    name: 'sbsk-retired-sw',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: readFileSync(new URL('./src/pwa/retired-sw.js', import.meta.url), 'utf8'),
      });
    },
  };
}

// The build's own id, written to version.json. A page that has been open for days asks for this
// file, and offers a reload when it names a newer build (src/utils/pwa.ts, `watchForNewBuild`).
// The checked-out commit, not GITHUB_SHA: the nightly rebuild checks out an older commit than the
// one the workflow runs on, and the same code must give the same id.
function buildId(): string {
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
      .slice(0, 7);
  } catch {
    return (process.env.GITHUB_SHA ?? 'lokal').slice(0, 7);
  }
}

function versionFile(id: string): Plugin {
  return {
    name: 'sbsk-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ build: id }),
      });
    },
  };
}

// What the worker never precaches: the Studio-only chunks (filled in by `studioOnlyChunks` once the
// bundle exists, which is why this stays one shared array) and 404.html. The worker answers every
// page load with index.html, and the /v2/ build deletes its 404.html (only the root one is served
// by Pages), so a precache entry for it fails the install there and leaves /v2/ with no worker.
const NEVER_PRECACHED = ['404.html'];
const precacheIgnores: string[] = [...NEVER_PRECACHED];

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const features = resolveFeatures(env);

  return {
    base: env.VITE_BASE || '/',
    // Shown in the board's «Varsler» panel so it is clear which build an installed app runs.
    define: {
      // The commit only, no build time: the nightly rebuild of the same commit must give
      // identical files, or every installed app would be offered an «update» each day.
      __BUILD_ID__: JSON.stringify(buildId()),
    },
    plugins: [
      tailwindcss(),
      react(),
      svgr(),
      // Installable app and offline shell. Our own worker (src/sw.ts) because push handlers
      // will live in it. `registerType: 'prompt'`: a new version waits for the visitor's OK.
      studioOnlyChunks(precacheIgnores),
      ...(features.app ? [] : [retiredServiceWorker()]),
      versionFile(buildId()),
      VitePWA({
        // Off: no worker, no manifest, no precache. `virtual:pwa-register` still resolves.
        disable: !features.app,
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          name: 'Stavanger Brettspillklubb',
          short_name: 'SBSK',
          lang: 'nb',
          description: 'Kalender, arrangementer og medlemsside for Stavanger Brettspillklubb.',
          display: 'standalone',
          // --color-darkestblue / --color-darkblue in src/index.css.
          background_color: '#031f3b',
          theme_color: '#002f5f',
          start_url: `${env.VITE_BASE || '/'}?source=pwa`,
          scope: env.VITE_BASE || '/',
          icons: [
            { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'pwa-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            { name: 'Kalender', url: `${env.VITE_BASE || '/'}kalender` },
            // Only with the member portal on (src/config/features.ts).
            ...(features.memberPortal
              ? [{ name: 'Medlemsportal', url: `${env.VITE_BASE || '/'}medlemsportal` }]
              : []),
          ],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,avif}'],
          // The Studio is several MB and only for editors: never precached.
          // The Studio-only chunks and 404.html; see `precacheIgnores`.
          globIgnores: precacheIgnores,
          maximumFileSizeToCacheInBytes: 2_000_000,
        },
      }),
      contentSecurityPolicy({ supabaseUrl: env.VITE_SUPABASE_URL, dev: command === 'serve' }),
      // The Pages origin, as in `src/utils/internalLinks.ts`; `SITE_ORIGIN` overrides it.
      calendarFeed(
        new URL(env.VITE_BASE || '/', env.SITE_ORIGIN || 'https://mamf92.github.io').href,
      ),
    ],
  };
});
