# Feature flags

Features are switched on and off, not removed. One file holds every switch:
[`src/config/features.ts`](../src/config/features.ts).

## How it works

- Each feature has a `live` value (the live site) and a `preview` value (the `/redesign/` preview).
- The values are read when the site is built. A change goes live with the next deploy, about
  5 minutes after the merge.
- The code reads the flags through [`src/utils/featureFlags.ts`](../src/utils/featureFlags.ts).
  Do not read `import.meta.env.VITE_ENABLE_*` anywhere else.
- An environment variable set to `true` or `false` overrides the file. The unit tests and the
  Playwright suite use this to keep hidden code covered.

## Security rule

A flag hides routes, links and UI. It does not protect data.

- Row level security, `admin_session()` and the invite-only sign-up trigger stay on whatever a
  flag says.
- A hidden feature must be as safe as a visible one. Check this before you hide a feature
  instead of finishing it.

## Turn a feature on or off

1. Open `src/config/features.ts`.
2. Change `live` (or `preview`) for the feature.
3. Open a pull request. CI runs the full suite.
4. Merge. The deploy ships the change.

To let the board try a feature first, set `preview: true` and `live: false`. The board then
tests it at `<site>/redesign/`.

## Add a new flag

1. Add an entry to `FEATURES` in `src/config/features.ts`, with its own `VITE_ENABLE_*` name.
2. Export a boolean for it from `src/utils/featureFlags.ts`.
3. Gate the route in `src/main.tsx`, the links, and the UI.
4. If tests need it on, set its variable in `vitest.config.ts` and `playwright.config.ts`.

## The flags

| Key            | Name                                        | Hides                                                                          |
| -------------- | ------------------------------------------- | ------------------------------------------------------------------------------ |
| `newDesign`    | Nytt design                                 | The new look; Spillbordet and «Merker» exist only here                         |
| `memberPortal` | Medlemmer: Bli medlem, innlogging, Min side | Application form, «Logg inn», member sign-up, Min side, privacy and terms      |
| `boardPortal`  | Styreportal (bare via lenke)                | /login, /to-faktor, /styreportal by URL only. On whenever `memberPortal` is on |
| `eventSignup`  | Påmelding til arrangementer                 | Member sign-up buttons and «who is coming» in the calendar and on event pages  |
| `gameTables`   | Spillbordet                                 | Game tables on event pages, the member event page, the check-in tables panel   |
| `badges`       | Merker                                      | «Merker» tab, «Neste merke», badge stats on Min side and the member front page |
| `contactForm`  | Kontaktskjema                               | The form on «Kontakt oss» (off shows the club email)                           |
| `english`      | Engelsk                                     | The NO/EN toggle                                                               |
| `installApp`   | «Lagre siden som app» for medlemmer         | The install card on Min side (the board card always shows)                     |
| `boardPush`    | Varsler til styret                          | «Varsler» in Styreportal                                                       |
| `memberPush`   | Varsler til medlemmer                       | Member push (reminders, club news)                                             |

`eventSignup`, `gameTables` and `badges` need `memberPortal`. `gameTables` also needs `newDesign`
for its pages.
