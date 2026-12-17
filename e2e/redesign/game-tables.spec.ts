import { readFileSync } from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {
  DROP_IN_DATASET,
  FESTIVAL_BGM,
  UPCOMING_EVENT,
  stubSanityWithContent,
} from '../fixtures/sanity';
import { PROFILES, stubSupabase } from '../fixtures/supabase';

// Spillbordet on an event page (docs/plans/phase-7-spillbordet.md), for a signed-in member.
// The floor is a small in-memory model of what the database functions do.

const GAMES = [
  ['game-catan', 'Catan', 'catan', 3, 4],
  ['game-cascadia', 'Cascadia', 'cascadia', 1, 4],
  ['game-calico', 'Calico', 'calico', 1, 4],
  ['game-azul', 'Azul', 'azul', 2, 4],
].map(([id, title, file, min, max]) => ({
  _id: id,
  _type: 'game',
  title,
  difficulty: 2,
  time: '30–60',
  players: `${min}–${max}`,
  playersMin: min,
  playersMax: max,
  image: { _type: 'image', asset: { _type: 'reference', _ref: `image-${file}-200x200-webp` } },
}));

type Seat = {
  supabase_id: string | null;
  name: string | null;
  surname: string | null;
  photo_url: null;
  me: boolean;
  hidden: boolean;
};
type Table = {
  id: string;
  event_id: string;
  scope_id: string;
  kind: 'open' | 'game';
  game_id: string | null;
  game_title: string | null;
  seats: Seat[];
};

const me = (): Seat => ({
  supabase_id: PROFILES[0].supabase_id as string,
  name: PROFILES[0].name as string,
  surname: 'Testesen',
  photo_url: null,
  me: true,
  hidden: false,
});
const other = (name: string): Seat => ({
  supabase_id: `id-${name}`,
  name,
  surname: null,
  photo_url: null,
  me: false,
  hidden: false,
});
const hidden = (): Seat => ({
  supabase_id: null,
  name: null,
  surname: null,
  photo_url: null,
  me: false,
  hidden: true,
});

async function stubFloor(page: Page, start: Table[]) {
  const floor = structuredClone(start);
  const json = (route: Route, body: unknown) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  const sit = (table: Table) => {
    if (!table.seats.some((s) => s.me)) table.seats.push(me());
  };

  await page.route('**://*.supabase.co/rest/v1/game_table_floor**', (route) => {
    const query = new URL(route.request().url()).searchParams;
    const eventId = query.get('event_id')?.replace(/^eq\./, '');
    const scopeId = query.get('scope_id')?.replace(/^eq\./, '') ?? '';
    return json(
      route,
      floor
        .filter((t) => t.event_id === eventId && t.scope_id === scopeId)
        .map((t) => ({
          ...t,
          seat_count: t.seats.length,
          me_seated: t.seats.some((s) => s.me),
        })),
    );
  });
  await page.route('**://*.supabase.co/rest/v1/rpc/game_table_*', async (route) => {
    const fn = new URL(route.request().url()).pathname.split('/').pop();
    const body = route.request().postDataJSON() as Record<string, string>;
    if (fn === 'game_table_suggest') {
      const here = (t: Table) =>
        t.event_id === body.p_event_id && t.scope_id === (body.p_scope_id ?? '');
      let table = floor.find((t) => here(t) && t.game_id === body.p_game_id);
      if (!table) {
        table = {
          id: `t-${body.p_scope_id ?? ''}-${body.p_game_id}`,
          event_id: body.p_event_id,
          scope_id: body.p_scope_id ?? '',
          kind: 'game',
          game_id: body.p_game_id,
          game_title: body.p_game_title,
          seats: [],
        };
        floor.push(table);
      }
      sit(table);
      return json(route, table.id);
    }
    if (fn === 'game_table_join_open') {
      let table = floor.find(
        (t) =>
          t.event_id === body.p_event_id &&
          t.scope_id === (body.p_scope_id ?? '') &&
          t.kind === 'open',
      );
      if (!table) {
        table = {
          id: `t-open-${body.p_event_id}-${body.p_scope_id ?? ''}`,
          event_id: body.p_event_id,
          scope_id: body.p_scope_id ?? '',
          kind: 'open',
          game_id: null,
          game_title: null,
          seats: [],
        };
        floor.push(table);
      }
      sit(table);
      return json(route, table.id);
    }
    const table = floor.find((t) => t.id === body.p_table_id)!;
    if (fn === 'game_table_join') sit(table);
    if (fn === 'game_table_leave') {
      table.seats = table.seats.filter((s) => !s.me);
      if (!table.seats.length && table.kind === 'game') floor.splice(floor.indexOf(table), 1);
    }
    return json(route, null);
  });
  // The box pictures, from the repo's own copies.
  await page.route('**://cdn.sanity.io/images/**', (route) => {
    const name = new URL(route.request().url()).pathname.match(/\/([a-z-]+)-200x200\.webp$/)?.[1];
    return route.fulfill({
      status: 200,
      contentType: 'image/webp',
      body: readFileSync(`src/assets/images/games/${name}.webp`),
    });
  });
}

const START: Table[] = [
  {
    id: 't-open',
    event_id: UPCOMING_EVENT._id,
    scope_id: '',
    kind: 'open',
    game_id: null,
    game_title: null,
    seats: [other('Ola'), hidden()],
  },
  {
    id: 't-game-catan',
    event_id: UPCOMING_EVENT._id,
    scope_id: '',
    kind: 'game',
    game_id: 'game-catan',
    game_title: 'Catan',
    seats: [other('Kari'), other('Jon')],
  },
];

// A level 1 game night: no public page, but a member page with Spillbordet.
const GAME_NIGHT = {
  ...UPCOMING_EVENT,
  _id: 'event-game-night',
  title: 'Spillkveld, partallsuke',
  slug: { _type: 'slug', current: 'spillkveld-partallsuke' },
  hasDetailPage: false,
};

test.beforeEach(async ({ page }) => {
  await stubSanityWithContent(page, [...DROP_IN_DATASET, GAME_NIGHT, ...GAMES]);
  await stubSupabase(page, { isAdmin: false, aal: 'aal1' });
  await stubFloor(page, START);
});

test('a member picks a game, sits at «Åpen for alt», and stands up again', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/arrangementer/${UPCOMING_EVENT.slug.current}`);

  const section = page.getByRole('region', { name: 'Spillbordet' });
  await expect(section.getByRole('heading', { name: 'Catan' })).toBeVisible();
  await expect(section.getByText('Mangler 1 · 3–4')).toBeVisible();
  await expect(
    section.getByRole('list', { name: 'Åpen for alt' }).getByTitle('Et medlem'),
  ).toBeVisible();

  const search = section.getByRole('combobox', { name: 'Foreslå et spill' });
  await search.fill('ca');
  await expect(
    section.getByRole('option', { name: /Catan.*Står på bordet · 2 sitter/ }),
  ).toBeVisible();
  await section.getByRole('option', { name: /Cascadia/ }).click();
  await expect(section.getByRole('heading', { name: 'Cascadia' })).toBeVisible();
  await expect(section.getByRole('status')).toHaveText('Nytt bord: Cascadia. Du sitter ved det.');

  await section.getByRole('button', { name: /Sett deg ved Åpen for alt/ }).click();
  await expect(section.getByRole('button', { name: 'Reis deg fra Åpen for alt.' })).toBeVisible();
  await expect(section.getByText('Du sitter ved:')).toBeVisible();

  await section.getByRole('button', { name: 'Reis deg fra Cascadia.' }).click();
  await expect(section.getByRole('heading', { name: 'Cascadia' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Spillbordet has no serious accessibility violations', async ({ page }) => {
  await page.goto(`/arrangementer/${UPCOMING_EVENT.slug.current}`);
  await expect(page.getByRole('heading', { name: 'Catan' })).toBeVisible();
  const results = await new AxeBuilder({ page }).include('#spillbordet').analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious).toEqual([]);
});

test('a level 1 game night has a member page with Spillbordet', async ({ page }) => {
  await page.goto(`/medlemsportal/arrangementer/${GAME_NIGHT.slug.current}`);
  await expect(page.getByRole('heading', { level: 1, name: GAME_NIGHT.title })).toBeVisible();
  const section = page.getByRole('region', { name: 'Spillbordet' });
  await expect(section.getByRole('combobox', { name: 'Foreslå et spill' })).toBeVisible();
});

test('a festival has one floor per day, with a day switcher', async ({ page }) => {
  await page.goto(`/arrangementer/${FESTIVAL_BGM.slug.current}`);
  const section = page.getByRole('region', { name: 'Spillbordet' });
  const days = section.getByRole('group', { name: 'Velg dag' });
  await expect(days.getByRole('button', { name: 'Åpningskveld' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const search = section.getByRole('combobox', { name: 'Foreslå et spill' });
  await search.fill('azu');
  await section.getByRole('option', { name: /Azul/ }).click();
  await expect(section.getByRole('heading', { name: 'Azul' })).toBeVisible();

  // The next day has its own, empty floor.
  await days.getByRole('button').nth(1).click();
  await expect(section.getByRole('heading', { name: 'Azul' })).toHaveCount(0);
  await expect(section.getByText('Du sitter ikke ved noe bord ennå.')).toBeVisible();

  await days.getByRole('button', { name: 'Åpningskveld' }).click();
  await expect(section.getByRole('heading', { name: 'Azul' })).toBeVisible();
});
