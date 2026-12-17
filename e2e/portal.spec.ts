import { expect, test, type Page } from '@playwright/test';
import {
  FESTIVAL_BGM,
  stubSanityEmpty,
  stubSanityWithContent,
  UPCOMING_EVENT,
} from './fixtures/sanity';
import { AUTH_USER, MEMBERS, PROFILES, stubSupabase, verifiedSession } from './fixtures/supabase';

// The two portal routes, in a real browser, with a real session.
//
// Until this file, the only thing that had ever reached one of them was dialog.spec.ts, which
// signs in to get at a live <dialog> and asserts nothing about the loaders themselves. Every
// failure mode was untested: both loaders redirect to /login without a session, and #163 routed
// their faults to the shared error boundary — an improvement nothing could see.
//
// See e2e/fixtures/supabase.ts for how the session is faked without an account or a credential.

const MEMBER_PORTAL = '/medlemsportal';
const BOARD_PORTAL = '/styreportal';

/** Uncaught render faults do not fail a Playwright test on their own; collected, they can. */
function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test.beforeEach(async ({ page }) => {
  // The portals render no Sanity content, but the shell around them must not reach for any.
  await stubSanityEmpty(page);
});

for (const route of [MEMBER_PORTAL, BOARD_PORTAL]) {
  test(`${route} sends a signed-out visitor to login`, async ({ page }) => {
    await stubSupabase(page, { signedIn: false });

    await page.goto(route);

    await expect(page).toHaveURL(/\/login\?reason=not_authenticated(&neste=[^&]+)?$/);
    // The reason is not decoration: it is what tells a visitor why they are looking at a login
    // form they did not ask for.
    await expect(page.getByText('Det ser ut som at du ikke er logget inn.')).toBeVisible();
  });

  test(`${route} sends a visitor with a rejected session to login`, async ({ page }) => {
    // A stored session the backend refuses — expired, or signed out from another tab. The token
    // is in localStorage either way, so only the server's answer separates this from a real one.
    await stubSupabase(page, { authStatus: 401 });

    await page.goto(route);

    await expect(page).toHaveURL(/\/login\?reason=not_authenticated(&neste=[^&]+)?$/);
  });
}

test('the member portal signs out a member the board has disabled', async ({ page }) => {
  await stubSupabase(page, { isAdmin: false, isActive: false });
  await page.route('**://*.supabase.co/auth/v1/logout**', (route) =>
    route.fulfill({ status: 204, body: '' }),
  );

  await page.goto(MEMBER_PORTAL);

  await expect(page).toHaveURL(/\/login\?reason=disabled$/);
  await expect(page.getByText('Kontoen er deaktivert.')).toBeVisible();
});

test('a member who has not accepted the terms lands on first-time setup', async ({ page }) => {
  await stubSupabase(page, {
    isAdmin: false,
    profiles: [{ ...PROFILES[0], terms_accepted_version: null, terms_accepted_at: null }],
  });

  await page.goto(MEMBER_PORTAL);

  await expect(page).toHaveURL(/\/lag-medlemsprofil\?neste=%2Fmedlemsportal$/);
  await expect(page.getByLabel('Fornavn')).toHaveValue(PROFILES[0].name);
  await expect(page.getByRole('link', { name: 'personvernerklæringen' })).toBeVisible();
});

test('a listed member signs in with an emailed code', async ({ page }) => {
  // A member without an authenticator: the emailed code is the whole sign-in.
  await stubSupabase(page, { signedIn: false, isAdmin: false, aal: 'aal1', hasFactor: false });
  await page.route('**://*.supabase.co/auth/v1/otp**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }),
  );
  await page.route('**://*.supabase.co/auth/v1/verify**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(verifiedSession()),
    }),
  );

  await page.goto('/login');
  await page.getByRole('button', { name: 'Send meg en engangskode i stedet' }).click();
  await page.getByLabel('E-post').fill(AUTH_USER.email);
  await page.getByRole('button', { name: 'Send meg en kode' }).click();
  await page.getByLabel('Kode fra e-posten').fill('123456');
  await page.getByRole('button', { name: 'Logg inn', exact: true }).click();

  await expect(page).toHaveURL(/\/medlemsportal$/);
});

test('an email that is not on the member list gets a plain answer', async ({ page }) => {
  await stubSupabase(page, { signedIn: false });
  await page.route('**://*.supabase.co/auth/v1/otp**', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ code: 'unexpected_failure', msg: 'Database error saving new user' }),
    }),
  );

  await page.goto('/lag-medlemsprofil');
  await page.getByLabel('E-post').fill('ukjent@example.test');
  await page.getByRole('button', { name: 'Send meg en kode' }).click();

  await expect(page.getByRole('alert')).toContainText('Vi fant ikke e-posten i medlemslisten');
});

test('the privacy policy and terms are linked from the footer', async ({ page }) => {
  await stubSupabase(page, { signedIn: false });

  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Personvern' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Personvernerklæring' })).toBeVisible();

  await page.getByRole('contentinfo').getByRole('link', { name: 'Vilkår' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Vilkår for medlemmer' })).toBeVisible();
});

test('the member portal renders the signed-in member profile', async ({ page }) => {
  const errors = collectPageErrors(page);
  await stubSupabase(page);

  await page.goto(MEMBER_PORTAL);

  await expect(page.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeVisible();
  await expect(page.getByText('Styremedlem og turneringsansvarlig.')).toBeVisible();
  // The same landmark contract the rest of the suite holds every public route to.
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

test('Min side suggests upcoming events and links settings', async ({ page }) => {
  const errors = collectPageErrors(page);
  await stubSanityWithContent(page);
  await stubSupabase(page, { isAdmin: false });

  await page.goto(MEMBER_PORTAL);

  await expect(page.getByRole('region', { name: 'Mine påmeldinger' })).toContainText(
    'Du er ikke påmeldt noe ennå',
  );
  const suggestions = page.getByRole('region', { name: 'Forslag til deg' });
  await expect(suggestions.getByText(UPCOMING_EVENT.title)).toBeVisible();
  await expect(
    suggestions.getByRole('button', { name: `Meld meg på ${UPCOMING_EVENT.title}` }),
  ).toBeVisible();
  const badges = page.getByRole('region', { name: 'Merker' });
  await expect(badges.getByRole('button', { name: /^Første kast, oppnådd/ })).toBeVisible();
  await badges.getByRole('button', { name: /^Stamgjest, ikke oppnådd ennå/ }).click();
  await expect(page.getByRole('dialog', { name: 'Stamgjest' })).toContainText('1 av 10');
  await page.getByRole('button', { name: 'Lukk' }).click();

  await page
    .getByRole('navigation', { name: 'Min side' })
    .getByRole('link', { name: 'Innstillinger' })
    .click();
  await expect(page).toHaveURL(/\/medlemsportal\/innstillinger$/);
  await expect(page.getByRole('checkbox', { name: /Vis meg med navn og bilde/ })).toBeChecked();
  const myData = page.getByRole('region', { name: 'Dine data' });
  await expect(myData.getByRole('button', { name: 'Last ned mine data' })).toBeVisible();
  await myData.getByRole('button', { name: 'Slett kontoen min' }).click();
  await expect(page.getByRole('dialog', { name: 'Slette kontoen din?' })).toBeVisible();
  await page.getByRole('button', { name: 'Avbryt' }).click();
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

test('the membership card shows the code to scan and an unpaid season', async ({ page }) => {
  const errors = collectPageErrors(page);
  await stubSanityWithContent(page);
  await stubSupabase(page, { isAdmin: false });

  await page.goto(`${MEMBER_PORTAL}/medlemskort`);

  const card = page.getByRole('region', { name: 'Medlemskort' });
  await expect(card).toContainText('Ingrid Hetland');
  await expect(card).toContainText('ikke betalt');
  const code = page.getByRole('img', { name: 'QR-kode for medlemskortet til Ingrid Hetland' });
  await expect(code.locator('path')).toHaveCount(1);
  await expect(page.getByText('0123 4567 89ab cdef 0123 4567 89ab cdef')).toBeVisible();
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

// #162 closed this hole for Sanity and left it open for Supabase: `getMembers()` was stubbed `[]`,
// so the list body never ran. An empty list renders nothing and cannot throw — which is exactly
// how #160 shipped a page that crashed on every real row while CI stayed green.
test('the board portal opens on the overview, with the register summarised', async ({ page }) => {
  const errors = collectPageErrors(page);
  // Real content, so the festival's localised title reaches the events panel.
  await stubSanityWithContent(page);
  // The three-member register these numbers are counted from, without the admin's own row.
  await stubSupabase(page, { members: MEMBERS });

  await page.goto(BOARD_PORTAL);

  await expect(page.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Styreportal' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Oversikt' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const events = page.getByRole('region', { name: 'Kommende arrangementer' });
  await expect(events.getByText(FESTIVAL_BGM.title.nb).first()).toBeVisible();
  await expect(events.getByText(UPCOMING_EVENT.title).first()).toBeVisible();
  // Three active members, one of whom (Trygve) has paid this season.
  const summary = page.getByRole('region', { name: 'Medlemmer' });
  await expect(summary.getByRole('link', { name: /^3\s*Aktive$/ })).toBeVisible();
  await expect(summary.getByRole('link', { name: /^2\s*Ikke betalt/ })).toBeVisible();
  await expect(summary.getByRole('link', { name: 'Send betalingspåminnelse (2)' })).toBeVisible();
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

test('the members tab renders real rows in Norwegian order, filtered from the URL', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await stubSupabase(page, { members: MEMBERS });

  await page.goto(`${BOARD_PORTAL}/medlemmer`);

  const rows = page.getByRole('list', { name: 'Medlemmer' }).getByRole('listitem');
  // By first name, Norwegian collation: Bjørn, Silje, Trygve. Every column the query returns is
  // on the row, so a column it stops returning shows up here.
  await expect(rows).toHaveCount(3);
  for (const [index, surname] of ['Aasen', 'Ødegård', 'Dahl'].entries()) {
    const member = MEMBERS.find((m) => m.surname === surname)!;
    const row = rows.nth(index);
    await expect(row).toHaveAccessibleName(`${member.name} ${member.surname}`);
    await expect(row).toContainText(member.email);
    await expect(row).toContainText(member.phone);
  }
  await expect(rows.nth(2)).toContainText(`Betalt ${new Date().getFullYear()}`);

  // The overview's "Ikke betalt" number links here with the filter in the URL.
  await page.goto(`${BOARD_PORTAL}/medlemmer?betalt=nei`);
  await expect(rows).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Ikke betalt/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

test('door check-in: pick the event, then find members to check in', async ({ page }) => {
  const errors = collectPageErrors(page);
  // A later route wins, so this replaces the empty Sanity stub from beforeEach.
  await stubSanityWithContent(page);
  await stubSupabase(page);

  await page.goto(`${BOARD_PORTAL}/innsjekk`);
  await page.getByRole('link', { name: new RegExp(UPCOMING_EVENT.title) }).click();

  await expect(page).toHaveURL(`${BOARD_PORTAL}/innsjekk/${UPCOMING_EVENT._id}`);
  await expect(page.getByRole('heading', { level: 2, name: UPCOMING_EVENT.title })).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Søk etter medlem' });
  await expect(search).toBeFocused();
  await search.fill('silje');
  await expect(page.getByRole('button', { name: 'Sjekk inn Silje Ødegård' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Sjekk inn/ })).toHaveCount(1);
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

test('a failing profile query renders the fault screen, not a developer stack trace', async ({
  page,
}) => {
  await stubSupabase(page, { fail: { profiles: 500 } });

  await page.goto(MEMBER_PORTAL);

  // What #163 put here. Before it, a rejected loader fell through to React Router's own screen.
  await expect(page.getByRole('heading', { name: 'Noe gikk galt hos oss' })).toBeVisible();
  // The whole point of hanging the boundary on the child route: the visitor can still leave.
  await expect(page.locator('header')).toBeVisible();
  await expect(page.locator('footer')).toBeVisible();
  // And it must not blame the visitor for our outage by bouncing them to login.
  await expect(page).toHaveURL(new RegExp(`${MEMBER_PORTAL}$`));
});

test('a profile row that does not exist is a fault, not an empty portal', async ({ page }) => {
  // PostgREST answers `.single()` over zero rows with PGRST116, which supabase-js turns into an
  // error — so a member whose profile row is missing gets the fault screen rather than a portal
  // rendering `undefined` into every field.
  await stubSupabase(page, { profiles: [] });

  await page.goto(MEMBER_PORTAL);

  await expect(page.getByRole('heading', { name: 'Noe gikk galt hos oss' })).toBeVisible();
});

test('retrying after a blip re-runs the loader and shows the portal', async ({ page }) => {
  await stubSupabase(page, { fail: { profiles: 500 } });
  await page.goto(MEMBER_PORTAL);
  await expect(page.getByRole('heading', { name: 'Noe gikk galt hos oss' })).toBeVisible();

  // Backend recovers. A later route takes precedence over the failing one.
  await stubSupabase(page);
  await page.getByRole('button', { name: 'Prøv igjen' }).click();

  // Revalidating rather than reloading is the behaviour under test: the visitor keeps their
  // place, and the loader runs again against a backend that now answers.
  await expect(page.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeVisible();
});

// The board portal's gate (src/loaders/requireAdminSession.ts). A signed-in member is not a login
// problem, so they fall back to the member portal with a reason; an admin who has not entered
// their second-factor code is sent to enter it.
test('a member who is not an admin falls back to the member portal', async ({ page }) => {
  await stubSupabase(page, { isAdmin: false });

  await page.goto(BOARD_PORTAL);

  await expect(page).toHaveURL(`${MEMBER_PORTAL}?reason=not_admin`);
  await expect(page.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Styreportal' })).toHaveCount(0);
  // #82: the fallback used to be silent. A non-admin now sees why they landed here.
  await expect(
    page.getByRole('status').filter({ hasText: 'Du har ikke administratortilgang' }),
  ).toHaveText('Du har ikke administratortilgang til styreportalen.');
});

test('an admin who has not entered their code is asked for it', async ({ page }) => {
  await stubSupabase(page, { aal: 'aal1', hasFactor: true });

  await page.goto(BOARD_PORTAL);

  await expect(page).toHaveURL(/\/to-faktor\?neste=%2Fstyreportal$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Bekreft at det er deg' }),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Sekssifret kode' })).toBeFocused();
});

// Martin's report (8 Dec): after a correct password, on the code step, the header already greeted
// him by name as if he were signed in. A password alone is not a sign-in for someone with a
// second factor, so the header shows only the way to finish it, and nothing about the person,
// until the code is in.
test('a password alone shows no name or portal links until the code is entered', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await stubSupabase(page, { signedIn: false, aal: 'aal1', hasFactor: true });
  const factorId = '22222222-2222-4222-8222-222222222222';
  const factor = {
    id: factorId,
    friendly_name: 'Autentiseringsapp 1',
    factor_type: 'totp',
    status: 'verified',
    created_at: '2026-01-01T09:00:00Z',
    updated_at: '2026-01-01T09:00:00Z',
  };
  await page.route('**://*.supabase.co/auth/v1/token?grant_type=password', (route) => {
    const session = verifiedSession();
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...session, user: { ...session.user, factors: [factor] } }),
    });
  });
  await page.route('**://*.supabase.co/auth/v1/factors/*/challenge', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'c1',
        type: 'totp',
        expires_at: Math.floor(Date.now() / 1000) + 300,
      }),
    }),
  );
  await page.route('**://*.supabase.co/auth/v1/factors/*/verify', async (route) => {
    const raised = await page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.endsWith('-auth-token'))!;
      return JSON.parse(localStorage.getItem(key)!);
    });
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...raised, access_token: AAL2_TOKEN(raised.access_token) }),
    });
  });

  await page.goto('/login');
  await page.getByLabel('E-post').fill(AUTH_USER.email);
  await page.getByLabel('Passord').fill('riktig-passord');
  await page.getByRole('button', { name: 'Logg inn', exact: true }).click();

  await expect(page).toHaveURL(/\/to-faktor\?neste=%2Fstyreportal$/);
  const banner = page.getByRole('banner');
  await expect(banner.getByRole('link', { name: 'Fullfør innlogging' })).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Logg ut' })).toBeVisible();
  await expect(banner.getByText(/Hei, |Ingrid/)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Styreportal' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Min side' })).toHaveCount(0);

  await page.getByRole('textbox', { name: 'Sekssifret kode' }).fill('123456');
  await page.getByRole('button', { name: 'Bekreft' }).click();

  await expect(page).toHaveURL(BOARD_PORTAL);
  await expect(banner.getByRole('button', { name: 'Hei, Ingrid' })).toBeVisible();
  await expect(banner.getByRole('link', { name: 'Fullfør innlogging' })).toHaveCount(0);
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

test('a session that owes its code shows the way to finish, even on a public page', async ({
  page,
}) => {
  await stubSupabase(page, { aal: 'aal1', hasFactor: true });

  await page.goto('/');

  const banner = page.getByRole('banner');
  await expect(banner.getByRole('link', { name: 'Fullfør innlogging' })).toHaveAttribute(
    'href',
    '/to-faktor',
  );
  await expect(banner.getByText(/Hei, /)).toHaveCount(0);
});

test('a board portal registry failure is a fault, not a fallback', async ({ page }) => {
  await stubSupabase(page, { fail: { members: 500 } });

  await page.goto(BOARD_PORTAL);

  await expect(page).toHaveURL(BOARD_PORTAL);
  await expect(page.getByRole('heading', { name: 'Noe gikk galt hos oss' })).toBeVisible();
});

// The scenario Martin hit on the first real login (19 Nov): the app was ahead of the database, so
// the `member_season_status` view answered 404, and the whole portal fell to the fault screen
// after a successful 2FA. Payment status is an enhancement of the register, not the register.
test('the overview survives a missing payment view and says so', async ({ page }) => {
  const errors = collectPageErrors(page);
  await stubSanityWithContent(page);
  await stubSupabase(page, { members: MEMBERS, fail: { member_season_status: 404 } });

  await page.goto(BOARD_PORTAL);

  await expect(page.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Noe gikk galt hos oss' })).toHaveCount(0);
  const summary = page.getByRole('region', { name: 'Medlemmer' });
  await expect(summary.getByRole('status')).toContainText('Betalingsstatus kunne ikke hentes');
  await expect(summary.getByRole('link', { name: /^3\s*Aktive$/ })).toBeVisible();
  // No number is better than a wrong one: with no status, "Ikke betalt" would read 3.
  await expect(summary.getByRole('link', { name: /Ikke betalt/ })).toHaveCount(0);

  await page.goto(`${BOARD_PORTAL}/medlemmer`);
  await expect(page.getByRole('list', { name: 'Medlemmer' }).getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('status')).toContainText('Betalingsstatus kunne ikke hentes');
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

// Admin first login, end to end: a session with no second factor is sent to enrolment, the
// enrolment names the club as the issuer (an authenticator app shows "localhost:3000" otherwise),
// the code is accepted, and the visitor lands on a loading overview.
test('an admin without a factor enrols, verifies, and reaches the overview', async ({ page }) => {
  const errors = collectPageErrors(page);
  await stubSanityWithContent(page);
  await stubSupabase(page, { aal: 'aal1', hasFactor: false });

  let enrolBody: Record<string, unknown> | null = null;
  const factorId = '33333333-3333-4333-8333-333333333333';
  await page.route('**://*.supabase.co/auth/v1/factors', (route) => {
    enrolBody = route.request().postDataJSON();
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: factorId,
        type: 'totp',
        friendly_name: enrolBody?.friendly_name,
        totp: {
          qr_code: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg"/>',
          secret: 'JBSWY3DPEHPK3PXP',
          uri: 'otpauth://totp/x',
        },
      }),
    });
  });
  await page.route('**://*.supabase.co/auth/v1/factors/*/challenge', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'c1',
        type: 'totp',
        expires_at: Math.floor(Date.now() / 1000) + 300,
      }),
    }),
  );
  await page.route('**://*.supabase.co/auth/v1/factors/*/verify', async (route) => {
    // What supabase-js stores as the raised session: the same user, an aal2 token.
    const raised = await page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.endsWith('-auth-token'))!;
      return JSON.parse(localStorage.getItem(key)!);
    });
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...raised, access_token: AAL2_TOKEN(raised.access_token) }),
    });
  });

  await page.goto(BOARD_PORTAL);

  await expect(page).toHaveURL(/\/to-faktor\/oppsett\?neste=%2Fstyreportal$/);
  await expect(page.getByRole('textbox', { name: 'Sekssifret kode' })).toBeVisible();
  expect(enrolBody).toMatchObject({ factor_type: 'totp', issuer: 'Stavanger Brettspillklubb' });

  await page.getByRole('textbox', { name: 'Sekssifret kode' }).fill('123456');
  await page.getByRole('button', { name: 'Slå på' }).click();

  await expect(page).toHaveURL(BOARD_PORTAL);
  await expect(page.getByRole('heading', { level: 1, name: 'Hei, Ingrid!' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Noe gikk galt hos oss' })).toHaveCount(0);
  expect(errors, `page threw: ${errors.join(', ')}`).toEqual([]);
});

/** Re-signs the payload of a stub token with `aal: aal2`; nothing verifies the signature. */
function AAL2_TOKEN(token: string): string {
  const [header, payload, signature] = token.split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  claims.aal = 'aal2';
  claims.amr = [{ method: 'totp', timestamp: claims.iat }];
  return `${header}.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.${signature}`;
}
