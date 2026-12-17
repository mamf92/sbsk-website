import { expect, test } from '@playwright/test';
import { stubSanityWithContent } from '../fixtures/sanity';
import { stubSupabase } from '../fixtures/supabase';

// Sign-in and sign-up in the new design: the forms on paper, beside what Min side gives you.

test.beforeEach(async ({ page }) => {
  await stubSanityWithContent(page);
  await stubSupabase(page, { signedIn: false });
});

test('/login shows the sign-in form in the new frame', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1, name: 'Velkommen tilbake' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Lag medlemsprofil/ }).first()).toBeVisible();
});

test('/lag-medlemsprofil asks for an email first', async ({ page }) => {
  await page.goto('/lag-medlemsprofil');
  await expect(page.getByRole('heading', { level: 1, name: 'Lag medlemsprofil' })).toBeVisible();
  await expect(page.getByRole('textbox').first()).toBeVisible();
});
