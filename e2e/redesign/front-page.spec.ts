import { expect, test } from '@playwright/test';
import {
  DATASET,
  GAME_LIGHT,
  POSTS,
  UPCOMING_TOURNAMENT,
  stubSanityWithContent,
} from '../fixtures/sanity';

// The new front page, as the new-design build shows it (VITE_ENABLE_REDESIGN on).

test.beforeEach(async ({ page }) => {
  await page.route('**://*.supabase.co/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await stubSanityWithContent(page);
});

test('the next event is the hero', async ({ page }) => {
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Neste arrangement' });
  await expect(hero).toBeVisible();
  await expect(hero.getByRole('button', { name: /Legg i kalenderen/ })).toBeVisible();
  await expect(hero.getByRole('link', { name: 'Vis i kart' })).toBeVisible();
});

test('«Legg i kalenderen» offers a calendar choice, and the file downloads', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('region', { name: 'Neste arrangement' })
    .getByRole('button', { name: /Legg i kalenderen/ })
    .click();
  await expect(page.getByRole('menuitem', { name: 'Google Kalender' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Outlook' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Last ned .ics-fil' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.ics$/);
});

test('the notice board links to the posts, and «Alle innlegg» has a page', async ({ page }) => {
  await page.goto('/');
  // The newest post stands in the hero; the board holds the rest.
  const hero = page.getByRole('region', { name: 'Neste arrangement' });
  await expect(hero.getByRole('link', { name: new RegExp(POSTS[0].title) })).toBeVisible();
  const board = page.getByRole('region', { name: 'Oppslagstavla' });
  await expect(board.getByRole('link', { name: new RegExp(POSTS[1].title) })).toBeVisible();
  await board.getByRole('link', { name: 'Alle innlegg' }).click();
  await expect(page).toHaveURL(/\/innlegg$/);
  await expect(page.getByRole('heading', { name: 'Innlegg', level: 1 })).toBeAttached();
});

test('special events get a poster', async ({ page }) => {
  await page.goto('/');
  const highlights = page.getByRole('region', { name: 'Kommende høydepunkter' });
  await expect(highlights.getByRole('heading', { name: UPCOMING_TOURNAMENT.title })).toBeVisible();
});

test('the page has one main landmark and no horizontal scroll on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Neste arrangement' })).toBeVisible();
  await expect(page.locator('main')).toHaveCount(1);
  // Measured on <main>: the shared header is checked by its own specs.
  const overflow = await page
    .locator('main')
    .evaluate((main) =>
      Math.max(
        0,
        ...[...main.querySelectorAll('*')].map(
          (el) => el.getBoundingClientRect().right - document.documentElement.clientWidth,
        ),
      ),
    );
  expect(overflow).toBeLessThanOrEqual(1);
});

test('the game banner leads to Brettspill and keeps the date above the fold', async ({ page }) => {
  // A game with a box picture, so the banner under the header has something to show.
  const withBox = DATASET.map((doc) =>
    doc === GAME_LIGHT
      ? { ...GAME_LIGHT, image: { _type: 'image', asset: { _ref: 'image-box-256x256-jpg' } } }
      : doc,
  );
  await page.unroute('**://*.sanity.io/**');
  await stubSanityWithContent(page, withBox);
  // A 900 px tall laptop screen.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Neste arrangement' });
  const date = hero.locator('.text-poster');
  await expect(date).toBeVisible();
  const box = await date.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(900);
  await page.getByRole('link', { name: 'Se alle spillene våre' }).click();
  await expect(page).toHaveURL(/\/v%C3%A5re-spill$|\/våre-spill$/);
});
