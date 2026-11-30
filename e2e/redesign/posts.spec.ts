import { expect, test } from '@playwright/test';
import { POSTS, stubSanityWithContent } from '../fixtures/sanity';

// «Innlegg» in the new design, as the /redesign/ preview builds it (VITE_ENABLE_REDESIGN on).
// See docs/plans/redesign-innlegg.md.

test.beforeEach(async ({ page }) => {
  await page.route('**://*.supabase.co/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await stubSanityWithContent(page);
});

const [newest, report] = POSTS;

test('the newest post leads, and every post links to its page', async ({ page }) => {
  await page.goto('/innlegg');
  await expect(page.getByRole('heading', { name: 'Innlegg', level: 1 })).toBeVisible();
  const lead = page.getByRole('region', { name: 'Nyeste innlegg' });
  await expect(lead.getByRole('link', { name: new RegExp(newest.title) })).toBeVisible();
  await page.getByRole('link', { name: new RegExp(report.title) }).click();
  await expect(page).toHaveURL(new RegExp(`/innlegg/${report.slug.current}$`));
  await expect(page.getByRole('heading', { name: report.title, level: 1 })).toBeVisible();
});

test('a category chip filters the list and lives in the URL', async ({ page }) => {
  await page.goto('/innlegg');
  await page.getByRole('button', { name: 'Spillkveldrapporter' }).click();
  await expect(page).toHaveURL(/kategori=spillkveldrapporter/);
  await expect(page.getByRole('status')).toContainText('i spillkveldrapporter');
  await expect(page.getByRole('link', { name: new RegExp(report.title) })).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(newest.title) })).toHaveCount(0);
  await page.getByRole('button', { name: 'Nullstill' }).click();
  await expect(page.getByRole('link', { name: new RegExp(newest.title) })).toBeVisible();
});

test('a search with no hits says so', async ({ page }) => {
  await page.goto('/innlegg?q=finnesikke');
  await expect(page.getByRole('heading', { name: 'Ingen innlegg passer' })).toBeVisible();
});

test('a post page offers more posts and the way back', async ({ page }) => {
  await page.goto(`/innlegg/${report.slug.current}`);
  const more = page.getByRole('complementary', { name: 'Flere innlegg' });
  await expect(more.getByRole('link', { name: new RegExp(newest.title) })).toBeVisible();
  await expect(more.getByRole('link', { name: new RegExp(report.title) })).toHaveCount(0);
  await page.getByRole('link', { name: 'Alle innlegg' }).first().click();
  await expect(page).toHaveURL(/\/innlegg$/);
});

test('no horizontal scroll on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ['/innlegg', `/innlegg/${newest.slug.current}`]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // Measured on <main>: the shared header is checked by its own specs. The category chips
    // scroll sideways inside their own row on purpose, so that row is left out.
    const overflow = await page
      .locator('main')
      .evaluate((main) =>
        Math.max(
          0,
          ...[...main.querySelectorAll('*')]
            .filter((el) => !el.closest('[role="group"]'))
            .map((el) => el.getBoundingClientRect().right - document.documentElement.clientWidth),
        ),
      );
    expect(overflow, path).toBeLessThanOrEqual(1);
  }
});

test('«Alle innlegg» on a post opened from a filtered list goes back to that list', async ({
  page,
}) => {
  await page.goto('/innlegg?kategori=spillkveldrapporter');
  await page.getByRole('link', { name: new RegExp(report.title) }).click();
  await expect(page).toHaveURL(new RegExp(`/innlegg/${report.slug.current}$`));
  await page.getByRole('link', { name: 'Alle innlegg' }).first().click();
  await expect(page).toHaveURL(/\/innlegg\?kategori=spillkveldrapporter$/);
});

test('Back puts the earlier search back in the field', async ({ page }) => {
  await page.goto('/innlegg?q=fullt');
  await page.getByRole('button', { name: 'Nullstill' }).click();
  await expect(page.getByRole('searchbox', { name: 'Søk i innlegg' })).toHaveValue('');
  await page.goBack();
  await expect(page.getByRole('searchbox', { name: 'Søk i innlegg' })).toHaveValue('fullt');
});
