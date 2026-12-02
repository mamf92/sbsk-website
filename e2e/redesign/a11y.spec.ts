import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { stubSanityWithContent } from '../fixtures/sanity';
import { stubSupabase } from '../fixtures/supabase';

// An axe scan of the new pages, in both themes. Serious and critical findings fail.

// Each route with a landmark that proves the new page rendered.
const ROUTES: [string, string][] = [
  ['/', 'Neste spillkveld'],
  ['/kalender', 'Sesongen på ett brett'],
  ['/arrangementer/spillkveld-torsdag', 'Med støtte fra'],
  ['/board-game-masters', 'Program'],
  ['/kalender/alle', 'Neste arrangement'],
  ['/innlegg', 'Nyeste innlegg'],
  ['/våre-spill', 'Spillene'],
  ['/om-oss', 'Styret vårt'],
  [
    '/kalender/alle?visning=maned',
    `I ${new Date().toLocaleDateString('nb-NO', { month: 'long', timeZone: 'Europe/Oslo' })}`,
  ],
];

for (const theme of ['light', 'dark'] as const) {
  for (const [route, region] of ROUTES) {
    test(`${theme} mode: ${route} has no serious accessibility violations`, async ({ page }) => {
      await stubSanityWithContent(page);
      await page.route('**://*.supabase.co/**', (r) =>
        r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
      );
      await page.addInitScript(
        (preference) => window.localStorage.setItem('theme-preference', preference),
        theme,
      );
      await page.goto(route);
      await expect(page.getByRole('region', { name: region })).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        blocking,
        blocking
          .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
          .join('\n'),
      ).toEqual([]);
    });
  }
}

// Min side and its sign-in pages, for a signed-in member and a signed-out visitor.
const MEMBER_ROUTES: [string, string, boolean][] = [
  ['/medlemsportal', 'Neste merke', true],
  ['/medlemsportal/merker', 'Merkesamlingen', true],
  ['/medlemsportal/medlemskort', 'Vis koden i døra', true],
  ['/medlemsportal/innstillinger', 'Passord', true],
  ['/login', 'Velkommen tilbake', false],
  ['/lag-medlemsprofil', 'Lag medlemsprofil', false],
];

for (const theme of ['light', 'dark'] as const) {
  for (const [route, heading, signedIn] of MEMBER_ROUTES) {
    test(`${theme} mode: ${route} (member) has no serious accessibility violations`, async ({
      page,
    }) => {
      await stubSanityWithContent(page);
      await stubSupabase(page, { isAdmin: false, aal: 'aal1', signedIn });
      await page.addInitScript(
        (preference) => window.localStorage.setItem('theme-preference', preference),
        theme,
      );
      await page.goto(route);
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        blocking,
        blocking
          .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
          .join('\n'),
      ).toEqual([]);
    });
  }
}
