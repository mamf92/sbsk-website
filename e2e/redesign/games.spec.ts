import { expect, test } from '@playwright/test';
import { GAME_HEAVY, GAME_LIGHT, stubSanityWithContent } from '../fixtures/sanity';

// «Brettspill» in the new design, as the /redesign/ preview builds it (VITE_ENABLE_REDESIGN on).
// See docs/plans/redesign-brettspill.md.

test.beforeEach(async ({ page }) => {
  await page.route('**://*.supabase.co/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await stubSanityWithContent(page);
});

test('the title band, the discount note and the games from Sanity', async ({ page }) => {
  await page.goto('/våre-spill');
  await expect(page.getByRole('heading', { name: 'Brettspill', level: 1 })).toBeVisible();
  await expect(page.getByText(/Medlemmer får 15 % rabatt/)).toHaveCount(1);
  const list = page.getByRole('region', { name: 'Spillene' });
  await expect(list.getByRole('heading', { name: GAME_LIGHT.title })).toBeVisible();
  await expect(list.getByRole('heading', { name: GAME_HEAVY.title })).toBeVisible();
});

test('a filter lives in the URL and survives a reload', async ({ page }) => {
  await page.goto('/våre-spill');
  await page.getByRole('button', { name: '5+' }).click();
  await expect(page).toHaveURL(/spillere=5%2B/);
  await page.reload();
  await expect(page.getByRole('button', { name: '5+' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: GAME_HEAVY.title })).toBeVisible();
  await expect(page.getByRole('heading', { name: GAME_LIGHT.title })).toHaveCount(0);
});

test('no horizontal scroll on a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/våre-spill');
  await expect(page.getByRole('region', { name: 'Spillene' })).toBeVisible();
  const overflow = await page
    .locator('main')
    .evaluate((main) => main.scrollWidth - main.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
