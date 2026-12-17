import { expect, test } from '@playwright/test';
import { stubSanityWithContent } from '../fixtures/sanity';

// The footer in the new design, as every page wears it. See docs/plans/redesign-footer.md.

test.beforeEach(async ({ page }) => {
  await page.route('**://*.supabase.co/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await stubSanityWithContent(page);
});

test('one band with the three lists and the settings', async ({ page }) => {
  await page.goto('/om-oss');
  const footer = page.locator('footer');
  for (const name of ['Klubben', 'Partnere', 'Kontakt']) {
    await expect(footer.getByRole('navigation', { name })).toBeVisible();
  }
  await expect(footer.getByRole('link', { name: 'Om oss' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(footer.getByRole('button', { name: 'Reduser animasjoner' })).toBeVisible();
  await expect(footer.getByText('All rights reserved')).toHaveCount(0);
});

test('links are touch-sized and the footer fits a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/om-oss');
  const footer = page.locator('footer');
  const kalender = await footer.getByRole('link', { name: 'Kalender' }).boundingBox();
  expect(kalender?.height).toBeGreaterThanOrEqual(44);
  const personvern = await footer.getByRole('link', { name: 'Personvern' }).boundingBox();
  expect(personvern?.height).toBeGreaterThanOrEqual(44);
  const overflow = await footer.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const pageOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(pageOverflow).toBeLessThanOrEqual(0);
});

test('the footer stays below the fold while a page loads on a phone', async ({ page }) => {
  // A slow backend: the loader waits, so the shell shows the loading state.
  await page.route('**://*.sanity.io/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.fallback();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/om-oss', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('status').filter({ hasText: 'Laster' })).toBeVisible();
  const footerTop = await page.locator('footer').evaluate((el) => el.getBoundingClientRect().top);
  expect(footerTop).toBeGreaterThanOrEqual(844);
});

test('«Tre på rad» in the footer: a move, then the computer answers', async ({ page }) => {
  await page.goto('/om-oss');
  const game = page.locator('footer').getByRole('region', { name: 'Tre på rad' });
  await expect(game.getByText('Din tur')).toBeVisible();
  await game.getByRole('button', { name: 'Rute 5: tom' }).click();
  await expect(game.getByRole('button', { name: 'Rute 5: Du' })).toBeVisible();
  // One square goes to the computer after its pause, and it is the visitor's turn again.
  await expect(game.getByRole('button', { name: /: Datamaskin$/ })).toHaveCount(1);
  await expect(game.getByText('Din tur')).toBeVisible();
});
