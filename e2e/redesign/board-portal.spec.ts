import { expect, test } from '@playwright/test';
import { stubSanityWithContent, UPCOMING_EVENT } from '../fixtures/sanity';
import { SAMPLE_MESSAGES } from '../fixtures/contact';
import { stubSupabase } from '../fixtures/supabase';

// The board portal in the new design (VITE_ENABLE_REDESIGN on), for an admin at aal2.

test.beforeEach(async ({ page }) => {
  await stubSanityWithContent(page);
});

test('the band says what is waiting, and each number leads to its tab', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await stubSupabase(page, { contactMessages: SAMPLE_MESSAGES });
  await page.goto('/styreportal');

  await expect(page.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeVisible();
  const waiting = page.getByLabel('Dette venter på styret');
  await expect(waiting.getByText('Nye meldinger')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kommende arrangementer' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gi et merke' })).toBeVisible();

  await page.getByRole('button', { name: 'Spillforklarer' }).click();
  const dialog = page.getByRole('dialog', { name: 'Gi «Spillforklarer»' });
  await expect(dialog.getByRole('checkbox').first()).toBeVisible();
  await page.keyboard.press('Escape');

  await waiting.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/styreportal\/meldinger$/);
  expect(errors).toEqual([]);
});

test('the member list has one button size per row', async ({ page }) => {
  await stubSupabase(page);
  await page.goto('/styreportal/medlemmer');
  const list = page.getByRole('list', { name: 'Medlemmer' });
  await expect(list.getByRole('listitem').first()).toBeVisible();
  const heights = await list
    .getByRole('listitem')
    .first()
    .getByRole('button')
    .evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect().height));
  expect(new Set(heights).size).toBe(1);
  expect(heights.length).toBeLessThanOrEqual(2);

  // The quiet actions live behind «Mer», reachable by keyboard.
  const more = list.getByRole('button', { name: /^Flere valg for/ }).first();
  await more.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Rediger' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
});

test('at the door the band shrinks and the search is above the fold on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await stubSupabase(page);
  await page.goto(`/styreportal/innsjekk/${UPCOMING_EVENT._id}`);
  await expect(page.getByLabel('Dette venter på styret')).toHaveCount(0);
  const search = page.getByRole('searchbox', { name: 'Søk etter medlem' });
  await expect(search).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Én gjest til' })).toBeVisible();
});

test('the account pages are translated in the new design', async ({ page }) => {
  await stubSupabase(page, { signedIn: false });
  await page.addInitScript(() => window.localStorage.setItem('sbsk-locale', 'en'));
  await page.goto('/glemt-passord');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Forgot your password?' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send link' })).toBeVisible();
});
