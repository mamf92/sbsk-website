# The footer in the new design — UI and UX plan

Status: **built** (15 Dec 2026). The first **shell run** of `redesign-playbook.md`. Covers
`src/components/layout/Footer.tsx`, which every page wears, on the MVP at the root and on
`/v2/`. The new footer sits behind `redesignEnabled` like every other redesigned piece; the
flag is on in both columns, so both addresses get it. The old footer stays for the flag-off
build (the e2e smoke suite and the unit tests).

Screenshots: project files `footer-redesign/` (before, after), desktop 1440 and phone 390,
light and dark, `live` and `v2` builds.

## 1. Who reads it, and what they want

| Reader                     | Arrives from                         | Wants first                                    |
| -------------------------- | ------------------------------------ | ---------------------------------------------- |
| Guest at the end of a page | Scrolled to the bottom of any page   | The club's email or Facebook group             |
| Someone looking for a page | The bottom of a long page on a phone | A page the header menu hides behind the burger |
| Partner or sponsor         | Any page                             | Våre partnere, «Bli støttespiller»             |
| Board member on `/v2/`     | Any page                             | «Logg inn»                                     |

## 2. What is wrong with today's footer

1. **A box inside a box.** A `darkestblue` panel sits inside a `darkblue` frame with 32 px of
   frame on every side. No other band in the new design does this (before shots).
2. **Big whitespace.** The panel has 64 px top and bottom padding, and the links are 72 px
   apart on desktop. On the MVP the footer is 609 px tall on desktop and 866 px on a phone,
   for 11 links. After: 437 px on desktop (`/v2/`, 13 links) and 630 px on a phone.
3. **The old button look.** «Reduser animasjoner» and «Lagre siden som app» are stacked,
   centred, filled `secondary` buttons. They are the loudest thing in the footer.
4. **The app button shows on the MVP.** The `app` flag is off at the root, and the root
   removes any installed app. The button still opens an install guide there.
5. **English copy.** «All rights reserved.» on a Norwegian page.
6. **The Facebook link is a 24 px icon** with no visible words. It is under the 44 px target
   size, and «Følg oss:» is a separate line of text.
7. **The dice is 48 px**, the header's is 40 px. The wordmark is `h2` size and wraps on two lines.
8. **Personvern and Vilkår** (on `/v2/`) sit in the page list between «Logg inn» and nothing.
   They are legal links, not pages a reader browses to.

## 3. Decisions

1. **One band, edge to edge, with its own edge.** `bg-darkestblue surface-dark` under a 4 px
   orange rule (`border-t-4 border-orange`). No inner panel, no dots. Padding 32 px on a phone,
   40 px on desktop. (First built as `bg-darkblue dot-pattern`; Martin found it ran into the
   pages that end on that same dotted band, such as sign-in and Bli medlem. Fixed 15 Dec.)
2. **Four columns on desktop, brand first.** Dice (40 px, like the header) and the wordmark on
   one line. Then three titled lists: «Klubben», «Partnere», «Kontakt». On a phone: brand row,
   then «Klubben» and «Partnere» side by side, then «Kontakt».
3. **Same links, same targets.** Every link stays: Bli medlem nå!, Kalender, Brettspill, Om oss,
   Kontakt oss, Logg inn (`v2` only), Våre partnere, Outland.no, Kjøp spill med rabatt,
   Bli støttespiller, the email, Facebook, Personvern and Vilkår (`v2` only).
4. **The list titles are plain text, not links.** «Bli medlem nå!» and «Våre partnere» were
   both a heading and a link. They become the first link in their list, so each title only names
   its list. The two links stay.
5. **Facebook in words.** «Facebook-gruppa vår», the words Kontakt oss already uses, with the
   external-link icon. Outland.no gets the same icon. Both say «(åpnes i ny fane)» to a screen
   reader.
6. **A bottom strip.** A white/20 hairline, then «© 2026 Stavanger Brettspillklubb» and the legal
   links on the left, the settings on the right. On a phone the settings come first, and they
   are first in the DOM too, so the focus order matches what the reader sees.
7. **One button size.** Both settings are `outline` `sm` buttons in one row. `outline` reads as a
   setting, not a call to action. On hover they turn white with navy ink in both themes:
   `outline`'s own light-mode hover fill (darkestblue) hardly shows on the navy band.
   «Reduser animasjoner» keeps `aria-pressed`, its icon change and the `shadow-1` it rests on
   when pressed.
8. **The app button needs the app.** It shows only when `pwaEnabled` (the `app` flag) and the
   site is not already installed. So the MVP shows no app button. Fixes problem 4 on the root.
9. **Only one link shows the current page.** «Kjøp spill med rabatt» and «Bli støttespiller»
   lead to pages «Klubben» lists, so they are plain links without the current-page underline.
10. **Links are 44 px tall.** `navLinkClassesBody` with `leading-8`, so the orange underline and
    the current-page state stay the same as the header's.

Rejected: an orange `Eyebrow` per list title. Three orange chips in a row would be louder than
the page above the footer. Plain small capitals in `white/70` are enough to name a list.

## 4. The header

The header keeps its look. It is already one navy band with a 40 px dice, which is what the new
footer matches. One change goes with the footer:

- **Same side padding.** The header's bar used 24 px on a phone; the footer and `PageTitleBand`
  use 16 px. The header now uses `px-4 sm:px-6`, so the logo, the page title and the footer
  start on one line.
- **No horizontal scroll at 320 px.** The 320 px check of this run found the burger 22 px off
  the screen (on main before this run). The smaller padding, `gap-2` between the groups and
  `gap-2` inside them below `sm` bring it back inside.

These two header changes are not behind `redesignEnabled`: the 320 px scroll is a bug in both
builds, and the old footer is a framed box with no edge to line up with.

## 5. States

- **MVP (`live`):** no «Logg inn», no Personvern or Vilkår, no app button.
- **`/v2/`:** «Logg inn» in «Klubben», Personvern and Vilkår in the bottom strip (44 px tall),
  the app button.
- **Installed app:** no app button.
- **Reduced motion on:** the toggle shows the `block` icon and rests on `shadow-1`.

## 6. Runthroughs

**UX pass.** Email and Facebook are in the first screen of the footer on a phone (the «Kontakt»
list). The page list matches the header's order. Each fact appears once in the footer. No
English is left. Nothing the reader cannot use is shown on the MVP. Two links lead to the same
pages as other links («Kjøp spill med rabatt» → Brettspill, «Bli støttespiller» → Kontakt oss):
kept on purpose, because a shell run keeps the site map. Question for Martin, not changed.

**UI pass.** Tokens only. One band, no inner box. The orange rule separates the footer from a
dotted navy band (light and dark), a white page (light) and the darkestblue page (dark). Dark
mode is the same band, by `surface-dark`. One button size (`sm`) in the one button row. Hover only through the
pointer-only `hover:` variant. No `h1`; the three list titles are `h2`. Links and buttons are at
least 36 px (buttons) and 44 px (links); the buttons are `sm` like every dense row. No
horizontal scroll at 320 px for the footer. The page had 22 px of scroll at 320 px, from the
header (section 4), fixed here.

## 7. Rules kept

- The MVP root shows no sign-in, member or app links. Each is gated by its flag.
- The footer stays `lang="nb"`, like the header.
- The dice and the wordmark stay two separate controls (#222), and both go home (#253).

## 8. While a page loads (15 Dec 2026)

Martin's finding, reproduced with Playwright on a phone (390 × 844) and a 6 s Sanity delay:
the header and the footer render at once, and the loading area (`RouteFallback`) was only as
tall as the space left between them. On a phone the footer filled two thirds of the screen,
right under the header. In dark mode the loading area was also white with black dots.

Decision: the loading area is a full screen tall (`min-h-dvh`), with the dots a third of the way
down, so the footer is always below the fold while a page loads. Only the shell's fallbacks
(`<RouteFallback screen />`) do this; a portal tab that loads under its band stays compact. It has the page colours
(`bg-white`, `dark:bg-darkestblue`). Rejected: a full-page spinner that hides the header too.
It would feel slower, and the header is useful while the page loads. Content still shows as
soon as it arrives. Shots: project files `footer-redesign/loading/`.

## 9. «Tre på rad» in the footer (16 Dec 2026)

Martin asked for a playable «Tre på rad» in the empty space under the dice logo, then for three
footer layouts with the game built in (mockups/tre-pa-rad/, mockups/footer-runde-2/). He picked
layout 3, «Midtbordet», and asked to keep it dark in light mode too.

Decisions:

- Behind the `footerGame` flag: on at /v2/, off in the MVP. Off keeps the footer of §3.
- Navy in both themes: a `darkblue` band, the 4 px orange rule as the edge, a `darkestblue`
  bottom strip. Checked against the dotted navy bands of «Bli medlem» and sign-in: the orange
  rule keeps them apart.
- Three columns on desktop: brand and «Kontakt», the game, «Klubben» and «Partnere». On a phone
  the game comes after the lists. Height at 1440 px: 448 px with the member portal on (§3: 449).
- The game: «Du» (orange meeple) plays against «Datamaskin» (navy meeple). The computer plays
  perfectly, except for a 30 % chance per move of a random move (`MISTAKE_CHANCE` in
  `src/utils/ticTacToe.ts`), so it can be beaten. Score and the opener live in memory only.
- The game comes after every link in the DOM, so a keyboard reaches the links first. The status
  line is `aria-live`; each square is a button named «Rute N: Du | Datamaskin | tom».

Runthroughs:

- UX: every link, label and target is unchanged (unit test runs both layouts). The game needs
  no instructions: «Din tur» shows the visitor's piece. No horizontal scroll at 320 px.
- UI: ink on the cream note is `darkestblue`; the link lists keep white on navy and 44 px rows.
  When a line wins, every piece outside it fades.

Shots: project files `footer-midtbordet/` (v2 on /om-oss, /bli-medlem, /login; live /om-oss
unchanged; desktop and phone, light and dark).

### 9b. Game under the logo, in the MVP (16 Dec 2026)

Martin asked to keep the four-column footer of the MVP, put «Tre på rad» under the logo and put
«Kontakt oss» under «Kontakt» with the email and Facebook.

- `footerGame` is now on at the root too (`live: true`). The footer keeps §3's four columns
  (`darkestblue`, orange rule); the game sits in the empty brand column, after every link in the
  DOM. On a phone it comes after the lists.
- «Kontakt oss» moved from «Klubben» to «Kontakt» in every layout (no duplicated info).
- «Midtbordet» (§9) was deleted the same day at Martin's word, on /v2/ too: one layout, no
  `footerMiddle` flag. It lives on in git history (#424) and mockups/footer-runde-2/.
