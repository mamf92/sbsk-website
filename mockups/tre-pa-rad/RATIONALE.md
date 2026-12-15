# Tre på rad in the footer — three options (mockup, 16 Dec 2026)

Martin's ask (15 Dec): on desktop the space under the dice logo is empty. Put a playable
tre på rad there, in the language of the redesigned pages, as three clearly different options.

The empty space is the footer's brand column (`FooterRedesign`, PR #419/#420). The three lists
beside it are 244–288 px tall; the logo row is 40 px. Every option fits in that gap, so **the
footer does not grow on desktop** (449 px with and without the game at 1440 px, measured).

**Mockup only.** Nothing here is imported by the site, no route or flag changed. The footer is
copied into `MockFooter.tsx` with one `game` slot; the pieces are the real ones from
`src/components/ui/` (`DiceLogo`, `Button`, `Eyebrow`, `Dialog`, `Segmented`, the meeple icon).

Run it: `npx vite` in the repo root, then open `http://localhost:5173/mockups/tre-pa-rad/`.
`?valg=a|b|c`, `?tema=mork`, `?bilde` (demo boards, no toolbar), `?vindu` (option C's dialog).
Screenshots: project files `footer-tre-pa-rad/`.

## Valg A — «Terningen» (recommended)

- **Board.** The logo's own die, grown to 152 px. The die's nine pip places
  (`src/utils/dieFace.ts` is already a 3 × 3 grid) are the nine squares. You lay white pips,
  like the logo's. The die answers in navy. Empty places are small dashed rings.
- **Play.** You against the computer, «Terningen». It wins when it can, blocks a line about to
  close and likes the middle, but never looks two moves ahead, so a fork beats it. Who starts
  alternates each game.
- **Brand.** A diagonal win is the die's real «3» face: «Du vant – med en treer!» The losing
  pips shrink away, so the die shows the face. The logo die rolls to cheer when you win.
- **Phone.** After the lists, die left, status right (+184 px).
- Copy: «Tre på rad», «Du mot terningen. Legg en hvit prikk.», «Terningen tenker …»,
  «Nytt kast».

## Valg B — «Kveldens parti»

- **Board.** A cream note pinned under the logo, like the notes on Oppslagstavla (cream, black
  hairline, orange offset shadow, `tilt-left`, an orange pin). The grid is four pen lines, no
  frame. A pen stroke crosses the winning three.
- **Play.** Two players on one screen: orange meeple against blue meeple. No computer.
- **Brand.** The club's whole idea is two people at one table. The score is tally marks, like a
  score pad, every fifth stroke crossing the four.
- **Phone.** The note spans the width after the lists (+230 px). At 1024 px it adds 26 px.
- Copy: «Kveldens parti», «To spillere, én skjerm», «Oransje sin tur», «Nytt parti».

## Valg C — «Slå styret»

- **Board.** Square tiles in the button language: hairline outline when empty, `lift` under a
  real pointer, press on tap. Your X is an orange tile, styret's O a white tile on an orange
  shadow.
- **Play.** You against «styret», a perfect computer (full minimax, tested: it never loses).
  A draw is the best result, and the copy says so: «Styret taper aldri. Klarer du uavgjort?»
- **Brand.** The pun: styret is the club's board and a board game's board. The record is a
  hairline row like `HairlineStats`: Seier · Uavgjort · Tap.
- **Phone.** One row after the lists, «Tre på rad mot styret» + «Spill», which opens the site's
  `Dialog` with bigger tiles (+68 px, the smallest).

## Recommendation: A

1. It fills exactly the empty space, and the footer keeps its height on desktop.
2. It grows out of the logo that already sits there, so it reads as the brand, not a widget.
   The dice easter egg (logo roll, tab icon) gets a sibling.
3. A visitor is alone on a website. B needs a second person; C can never be won.
4. The «treer» is a small surprise worth finding.

From B, A could borrow the score as tally marks. From C, the dialog idea is the fallback if
the phone footer must not grow.

## If built

- A shared `TicTacToe` piece in `src/components/ui/` with tests; `game.ts` moves to
  `src/utils/`. The die's edge shadow becomes a token (`--shadow-die`), not an arbitrary value.
- Behind a flag in `src/config/features.ts`, v2 first. Score lives in memory only: no storage,
  no personal data, nothing for GDPR.
- Footer plan (`docs/plans/redesign-footer.md`) gets a section; e2e smoke covers the shell.

## Runthroughs

**UX pass.** Links stay first: the game is last in the DOM and comes after the lists on a
phone. Each fact appears once (C's dialog dropped its eyebrow, which repeated the title). Each
button says what it does. Copy is plain Norwegian, one word per thing within each option.
Nothing needs sign-in. Status changes are read out (`aria-live`). Every square has a name
(«i midten: tom», «Rute 5: Oransje»).

**UI pass.** Colours from tokens only; one arbitrary shadow built from `var(--color-darkorange)`
(token if built). No gap larger than the band's padding; desktop height unchanged. No box in a
box of the same colour: A is orange, B cream, C sits straight on the band. One button size
(`sm`) per row, the footer's own. Hover only under a real pointer (`hover:` is pointer-only
here), and nothing hides behind hover: the ghost pip or meeple is a hint only. Focus visible on
every square (navy on orange and cream, orange on navy). Squares are 45 px (A), 48 px (B),
44 px (C), 64 px in C's dialog. No horizontal scroll at 320 px in any option. Dark mode: the
footer is navy in both themes; B's paper stays light, as paper does on every page.
