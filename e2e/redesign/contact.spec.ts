import { expect, test } from '@playwright/test';
import { stubSanityWithContent } from '../fixtures/sanity';

// Kontakt oss in the new design, as the /redesign/ preview builds it. See
// docs/plans/redesign-contact-form.md. Messages go to rpc/submit_contact_message.

test.beforeEach(async ({ page }) => {
  await page.route('**://*.supabase.co/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await stubSanityWithContent(page);
});

async function fillIn(page: import('@playwright/test').Page) {
  await page.getByLabel('Navn').fill('Kari Nordmann');
  await page.getByLabel('E-post', { exact: true }).fill('kari@eksempel.no');
  await page.getByLabel('Melding').fill('Hei! Kan vi låne lokalet en lørdag?');
}

test('a visitor sends a message with a topic and gets a receipt', async ({ page }) => {
  let body: Record<string, unknown> | null = null;
  await page.route('**://*.supabase.co/rest/v1/rpc/submit_contact_message', (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({ status: 204, body: '' });
  });
  await page.goto('/kontakt-oss');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Spør oss om hva som helst' }),
  ).toBeVisible();
  await page.locator('#main').getByText('Samarbeid', { exact: true }).click();
  await fillIn(page);
  await page.getByRole('button', { name: 'Send melding' }).click();

  await expect(page.getByRole('heading', { name: 'Takk, Kari!' })).toBeVisible();
  expect(body).toMatchObject({
    p_name: 'Kari Nordmann',
    p_email: 'kari@eksempel.no',
    p_topic: 'partnership',
    p_locale: 'nb',
    p_website: '',
  });
});

test('a rate-limited sender is told to wait, and keeps the message', async ({ page }) => {
  await page.route('**://*.supabase.co/rest/v1/rpc/submit_contact_message', (route) =>
    route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ code: 'P0001', message: 'rate_limited', details: null, hint: null }),
    }),
  );
  await page.goto('/kontakt-oss');
  await fillIn(page);
  await page.getByRole('button', { name: 'Send melding' }).click();
  await expect(page.getByText(/flere meldinger på kort tid/)).toBeVisible();
  await expect(page.getByLabel('Melding')).toHaveValue('Hei! Kan vi låne lokalet en lørdag?');
});

test('no horizontal scroll on a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/kontakt-oss');
  await expect(page.getByRole('button', { name: 'Send melding' })).toBeVisible();
  const overflow = await page
    .locator('main')
    .evaluate((main) => main.scrollWidth - main.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
