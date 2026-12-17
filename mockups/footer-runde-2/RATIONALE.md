# Footer, round 2 — three layouts with tre på rad built in (mockup, 16 Dec 2026)

Martin's ask (16 Dec): option B from round 1 (`../tre-pa-rad/`) is the game, but the goal is a
new footer. Three different layouts, each in its own colour from the design language, with
tre på rad part of the layout rather than added to it. The game shows «Tre på rad»; your side
is «Du», the other side the computer. The computer must be beatable.

**Mockup only.** Nothing in `src/` changed, no route or flag. The footers compose the real
pieces (`DiceLogo`, `Button`, `navLinkClassesBody`, `Segmented`, the meeple icon). Every link,
label and order is today's (`links.ts`).

Run it: `npx vite` in the repo root, then `/mockups/footer-runde-2/`. `?valg=1|2|3`,
`?tema=mork`, `?bilde` (a game under way, no toolbar). Screenshots: project files
`footer-runde-2/`.

## The game (all three)

- A pinned note: «Tre på rad», a pen-drawn board, orange meeple «Du» against blue meeple
  «Datamaskin», the score as tally marks, «Nytt parti». Who starts alternates.
- The computer plays perfect minimax, except that with `MISTAKE_CHANCE` (0.3, in
  `../tre-pa-rad/game.ts`) it plays a random free square. Perfect play never loses tre på
  rad, so without slips the best result is a draw. A test checks that it can be beaten.
- «Datamaskin», not «Computer»: the site is Norwegian-first. One word to swap.
- The note's paper, shadow and tilt come from the footer it sits in, so it never matches the
  band behind it.

## 1 · Oppslagstavla — navy

- Today's darkest-navy band and orange rule. Brand on top, then four cream notes pinned in a
  row, like the front page's notice board: Klubben, Partnere, Kontakt, Tre på rad. The game is
  simply the fourth note.
- Pins in orange, navy and dark orange; notes alternate their tilt.
- Height: 467 px on desktop (today 449). On a phone the notes stack: 1133 px (today 701).

## 2 · Oransje bord — orange

- The whole footer in the brand orange with navy ink, a navy rule on top and a navy strip below.
  Orange has its own edge against every page: white, navy dotted bands and the dark page.
- The game is the table on the left (cream note on a hard navy shadow); brand and the three
  lists on the right. The orange die sits on a navy tile, or it would vanish.
- Link rule and text are navy on orange (7.6:1). Height: 514 px desktop, 924 px phone.

## 3 · Midtbordet — cream, follows the theme

- Paper in light mode (cream, navy ink), navy in dark mode (white ink), under the orange rule.
  The only option that changes with the theme.
- Three columns: brand and Kontakt left, the game in the middle «of the room», Klubben and
  Partnere right. The game is white paper on cream (cream on navy in dark mode).
- Height: 448 px desktop (same as today), 922 px phone.

## Recommendation: 2 · Oransje bord

1. It is the boldest change and still pure brand: orange, navy, cream, hard shadow.
2. Orange gives the footer its own edge against every page, the problem PR #420 fixed by hand.
3. The game gets the most room and reads as the club's table, not a widget.
4. It keeps today's link layout, so nothing moves for readers.

3 is the calm choice (no height change, follows the theme). 1 is the most playful but the
longest on a phone.

## Runthroughs

**UX pass.** Links come before the game in the DOM in all three, so the keyboard and a phone
reach them first (in 2 the game sits left on desktop by CSS order). Every link and target is
today's. Each fact appears once. Copy is plain Norwegian; «Datamaskin» is the one word for the
computer, «Du» for you. Status is read out (`aria-live`); every square has a name
(«Rute 5: Du»). Nothing needs sign-in; the score lives in memory only (no storage, no
personal data).

**UI pass.** Colours from tokens; one arbitrary value per footer built from `var(--…)` (the
note shadows), tokens if built. No box in a box of the same colour: cream notes on navy, cream
on orange, white on cream. One button size (`sm`) per row. Hover only under a real pointer; the
ghost meeple is only a hint. Focus visible: navy outline on paper, orange on navy. Squares are
48 px. No horizontal scroll at 390 px. Dark mode: 1 and 2 are the same in both themes (as
today's footer); 3 turns navy. On cream and orange the current-page colour must be navy and
bold rather than orange (orange text fails there); the mockup has no current page.

## If built

- `TrePaRadNote` and `game.ts` move to `src/components/ui/` and `src/utils/` with tests.
- The chosen layout replaces `FooterRedesign` behind a flag, v2 first; the shell run in the
  playbook applies (every surface, loading state, e2e smoke).
