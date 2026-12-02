import { expect, test } from '@playwright/test';
import { stubSanityWithContent } from '../fixtures/sanity';
import { MY_BADGES, PROFILES, stubSupabase } from '../fixtures/supabase';

// Min side in the new design (VITE_ENABLE_REDESIGN on), for a member who is not on the board.

// `my_badges()` returns every badge; one manual badge shows the «Gis av styret» group.
const BADGES = [
  ...MY_BADGES,
  // Manual badges come with no progress or target, as `my_badges()` sends them.
  { slug: 'teacher', kind: 'manual', awarded_at: null, progress: null, target: null },
];

test.beforeEach(async ({ page }) => {
  await stubSanityWithContent(page);
  await stubSupabase(page, { isAdmin: false, aal: 'aal1', badges: BADGES });
});

test('the band greets the member and the four tabs are there', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/medlemsportal');

  await expect(
    page.getByRole('heading', { level: 1, name: `Hei, ${PROFILES[0].name}!` }),
  ).toBeVisible();
  const tabs = page.getByRole('navigation', { name: 'Min side' });
  for (const tab of ['Oversikt', 'Merker', 'Medlemskort', 'Innstillinger']) {
    await expect(tabs.getByRole('link', { name: tab })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Neste merke' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Kopier koden' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a badge opens a dialog that says what it takes', async ({ page }) => {
  await page.goto('/medlemsportal/merker');
  await expect(page.getByRole('heading', { name: 'Merkesamlingen' })).toBeVisible();
  await page.getByRole('button', { name: /^Første kast, oppnådd/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Første kast' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Gis av styret' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Spillforklarer, ikke oppnådd ennå, Gis av styret/ }),
  ).toBeVisible();
});

test('the card tab and the settings rows render', async ({ page }) => {
  await page.goto('/medlemsportal/medlemskort');
  await expect(page.getByRole('heading', { name: 'Vis koden i døra' })).toBeVisible();

  await page.goto('/medlemsportal/innstillinger');
  for (const row of ['Synlighet', 'Passord', 'Innlogging']) {
    await expect(page.getByRole('heading', { name: row })).toBeVisible();
  }
});
