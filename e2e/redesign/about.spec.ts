import { expect, test } from '@playwright/test';
import { ABOUT_PAGE, BOARD_MEMBER, stubSanityWithContent } from '../fixtures/sanity';

// «Om oss» in the new design, as the /redesign/ preview builds it (VITE_ENABLE_REDESIGN on).
// See docs/plans/redesign-om-oss.md.

test.beforeEach(async ({ page }) => {
  await page.route('**://*.supabase.co/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await stubSanityWithContent(page);
});

test('the Studio text, the fact card and the board', async ({ page }) => {
  await page.goto('/om-oss');
  await expect(page.getByRole('heading', { level: 1, name: ABOUT_PAGE.clubTitle })).toBeVisible();
  await expect(page.getByText(ABOUT_PAGE.clubBody[0])).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Kort fortalt' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: ABOUT_PAGE.boardTitle })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: BOARD_MEMBER.name })).toBeVisible();
  await expect(page.getByText('Astrid Lindgren')).toHaveCount(0);
});

test('no horizontal scroll on a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/om-oss');
  await expect(page.getByRole('heading', { name: BOARD_MEMBER.name })).toBeVisible();
  const overflow = await page
    .locator('main')
    .evaluate((main) => main.scrollWidth - main.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
