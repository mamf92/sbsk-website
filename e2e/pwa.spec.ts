import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

// Sanity and Supabase are unreachable in sandboxes; an empty answer is enough for the shell.
test.beforeEach(async ({ page }) => {
  await page.route('**://*.sanity.io/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"result":[]}' }),
  );
  await page.route('**://*.supabase.co/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
});

test('the manifest is linked and has the icons an install needs', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(new URL(href!, page.url()).href)).json();
  expect(manifest.display).toBe('standalone');
  const icons = manifest.icons as { sizes: string; purpose?: string }[];
  expect(icons.some((i) => i.sizes === '192x192')).toBe(true);
  expect(icons.some((i) => i.sizes === '512x512')).toBe(true);
  expect(icons.some((i) => i.purpose === 'maskable')).toBe(true);
});

test('after the first visit the shell and a deep link work offline', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The worker claims the page on activation; reload so this load goes through it.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.goto('/kalender');
  await expect(page.locator('#main')).not.toBeEmpty();
  await expect(page.getByRole('link', { name: 'Kalender' }).first()).toBeVisible();
});

test('clicking the dice changes the tab icon to the face it lands on', async ({ page }) => {
  await page.goto('/');
  const before = await page.locator('link[rel~="icon"]').count();
  expect(before).toBeGreaterThan(0);
  await page
    .getByRole('button', { name: /Terning viser/ })
    .first()
    .click();
  // The roll lasts about a second; the icon is set when the die lands.
  await expect(page.locator('link[rel~="icon"]')).toHaveCount(1);
  await expect
    .poll(() => page.locator('link[rel~="icon"]').getAttribute('href'))
    .toMatch(/^data:image\/svg\+xml,/);
});
