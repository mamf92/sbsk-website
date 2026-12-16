import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';

export default defineConfig({
  plugins: [react(), svgr()],
  // Supplied by vite-plugin-pwa at build time; tests never register a worker.
  resolve: {
    alias: {
      'virtual:pwa-register': new URL('./src/test/pwaRegisterStub.ts', import.meta.url).pathname,
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    // Placeholders so modules that construct a Supabase client at import time
    // load under test. Tests must mock the query helpers, never hit a network.
    env: {
      VITE_SUPABASE_URL: 'http://localhost:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'test-anon-key',
      // The portal is hidden in production (#213); tests keep it on so the gated routes and
      // components stay covered.
      VITE_ENABLE_MEMBER_PORTAL: 'true',
      // Same deal for the Kontakt oss form (#254): hidden in production, on here so the form
      // and its validation stay covered. `ContactSection.test.tsx` mocks the flag off to
      // cover the email-only state the site actually ships.
      VITE_ENABLE_CONTACT_FORM: 'true',
      // On in production too, since the event pages were translated (#185).
      VITE_ENABLE_I18N: 'true',
      // Every other flag pinned too, so the suite does not change when a `live` value in
      // src/config/features.ts is flipped. Tests that need the new design render it directly.
      VITE_ENABLE_REDESIGN: 'false',
      VITE_ENABLE_PORTAL_ROUTES: 'true',
      VITE_ENABLE_EVENT_SIGNUP: 'true',
      VITE_ENABLE_GAME_TABLES: 'true',
      VITE_ENABLE_BADGES: 'true',
      VITE_ENABLE_INSTALL_APP: 'true',
      VITE_ENABLE_PWA: 'true',
      VITE_ENABLE_PUSH: 'true',
      VITE_ENABLE_MEMBER_PUSH: 'false',
      VITE_ENABLE_FOOTER_GAME: 'true',
      VITE_ENABLE_FOOTER_MIDDLE: 'false',
    },
    setupFiles: ['./src/test/setup.ts'],
    // Setting `exclude` replaces vitest's defaults rather than extending them,
    // so the node_modules glob has to be recursive: a bare `node_modules/**`
    // misses nested checkouts such as .claude/worktrees/*/node_modules, and
    // vitest then runs our dependencies' own test suites.
    // Playwright specs use their own runner; keep them out of vitest too.
    exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**', '.claude/worktrees/**'],
  },
});
