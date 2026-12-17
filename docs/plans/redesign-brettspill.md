# Brettspill in the new design — UI and UX plan

Status: **built** (1 Dec 2026), behind `redesignEnabled` like the rest of the `/redesign/`
preview. Covers `/våre-spill` («Brettspill»). The live site keeps today's page until the flag is
turned on there.

## 1. Who reads it, and what they want

| Reader                     | Arrives from                          | Wants                                                        |
| -------------------------- | ------------------------------------- | ------------------------------------------------------------ |
| Guest before a spillkveld  | The menu, or «Lær et spill» on Hjem   | What games are on the table. Do I need to know them already? |
| Regular planning a table   | The menu                              | A game for 5 people, or an easy one for a new friend.        |
| Member about to buy a game | The menu, or the footer's rabatt link | The Outland discount, and the rules video before buying.     |

The list is short: 17 games today (the bundled list, since Sanity has no `game` documents yet).
It must look good with 17 and still work with 60.

## 2. What is wrong with today's page

1. **The hero is a stock photo under a white wash.** It takes 62 % of the screen, the title is
   small, and it looks like no other page in the new design.
2. **The discount is said 17 times.** Every card repeats «Medlemmer får 15 % rabatt hos Outland».
   That is duplicated info.
3. **Filters take three rows** (search, then two captioned chip rows) before the first game.
4. **A phone scrolls about 14 000 px.** Every card is a full-width square photo plus five rows of
   text and buttons.
5. **Filters are not in the URL**, so «games for 5+» cannot be shared or kept on Back.

## 3. Decisions

1. **Title band, same as `/kalender` and `/innlegg`.** The shared `PageTitleBand`: navy band with
   dots, «Brettspill» in poster size, one sentence. New: an optional `art` image on the right,
   faded into the band on a wide screen and a short strip under the text on a phone.
2. **New header art in the house style** (`docs/IMAGE_DESIGN_LANGUAGE.md`): a fan of cream cards,
   one orange meeple and two hexagonal tiles on plain navy, text-free, left half empty for the
   title. Bundled as `src/assets/images/games-hero.webp` (55 KB). The band always
   uses it: a Studio photo, made for the old full-bleed hero, would sit under white text. An
   internal link set on the Studio hero replaces «Bli medlem» in the note.
3. **The discount is said once**, as a cream note in the band: «Medlemmer får 15 % rabatt hos
   Outland» with «Bli medlem» for a guest; a member reads that the code is copied when they press
   «Kjøp». Cards keep the buy button and the «−15 % MEDLEM» tag, and drop the repeated line.
4. **One toolbar: search, «Nivå» and «Spillere».** Chips in two short labelled groups, in one
   row on a wide screen; on a phone each group scrolls sideways. Same `Chip` and `Input` as
   Innlegg. No sort: alphabetical is the only order anyone uses.
5. **Filters live in the URL** (`?q=`, `?nivå=lett`, `?spillere=5+`), as on `/innlegg` and
   `/kalender/alle`. A filtered list shows the count and «Nullstill».
6. **Cards are reused.** `GameCard` keeps its content and buttons, and gains a `list` layout:
   the hard shadow every card in the new design rests on, no repeated discount line, and on a
   phone a row (square photo beside genre and title) instead of a full-width photo. That roughly
   halves the phone scroll.
7. **Grid: 1 column on a phone, 2 on a tablet, 3 on a desktop**, in the content width (1024 px)
   like the other lists. No «Last inn flere»: all games are already loaded, so a reveal button
   would be fake loading.

## 4. States

- **No hits:** «Ingen spill passer» and «Nullstill».
- **Sanity failed or empty:** the bundled list shows, as today. A visitor never sees an empty page.

## 5. Rules kept

- Mobile first; no horizontal page scroll at 320 px.
- Dark mode by `dark:` only. Cards are white with navy ink in light mode, navy with white ink in
  dark mode, on `--shadow-2`.
- Hover only under a real pointer; the card itself does not lift, only its buttons do (nothing on
  the card is one link).
- Norwegian only: game texts are Norwegian, so no NO/EN toggle here, as today.
- Accessibility: one `h1`; chips are toggle buttons with `aria-pressed` in named groups; the
  result count is a `status`; the header art is decorative (`alt=""`).
- Shared parts in `src/components/ui/`: `PageTitleBand` (new `art` prop), `GameCard` (new
  `layout` prop). Game data, the sponsor and the discount dialog move to one module shared by
  the live page and the new one.
