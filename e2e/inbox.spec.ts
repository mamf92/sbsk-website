import { expect, test } from '@playwright/test';
import { stubSanityEmpty } from './fixtures/sanity';
import { SAMPLE_MESSAGES } from './fixtures/contact';
import { stubSupabase } from './fixtures/supabase';

// «Meldinger» in the Styreportal (docs/plans/board-inbox.md), with a signed-in admin at aal2.

test.beforeEach(async ({ page }) => {
  await stubSanityEmpty(page);
  await stubSupabase(page, { contactMessages: SAMPLE_MESSAGES });
});

test('the tab shows how many are new, and the inbox lists open messages', async ({ page }) => {
  await page.goto('/styreportal/meldinger');
  const tabs = page.getByRole('navigation', { name: 'Styreportal' });
  await expect(tabs.getByRole('link', { name: /Meldinger\s*2 nye/ })).toBeVisible();
  const list = page.getByRole('region', { name: 'Alle meldinger' });
  await expect(list.getByText('Kari Nordmann')).toBeVisible();
  await expect(list.getByText('Per Hansen')).toBeVisible();
  await expect(list.getByText('Lise Berg')).toHaveCount(0);
});

test('a message opens in the pane with its own URL', async ({ page }) => {
  await page.goto('/styreportal/meldinger');
  await page.getByRole('region', { name: 'Alle meldinger' }).getByText('Kari Nordmann').click();
  await expect(page).toHaveURL(/\/styreportal\/meldinger\/c0000000-0000-4000-8000-000000000001$/);
  const pane = page.getByRole('region', { name: 'Valgt melding' });
  await expect(pane.getByRole('heading', { name: 'Kari Nordmann' })).toBeVisible();
  await expect(pane.getByRole('button', { name: 'Jeg tar den' })).toBeVisible();
});

test('the overview says how many messages are new', async ({ page }) => {
  await page.goto('/styreportal');
  await expect(page.getByText('2 nye meldinger venter på noen i styret.')).toBeVisible();
});
