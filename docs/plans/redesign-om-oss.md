# Om oss in the new design — UI and UX plan

Status: **built** (1 Dec 2026), behind `redesignEnabled` like the rest of the `/redesign/`
preview. Covers `/om-oss`. The live site keeps today's page until the flag is turned on there.

## 1. Who reads it, and what they want

| Reader                       | Arrives from                            | Wants                                                 |
| ---------------------------- | --------------------------------------- | ----------------------------------------------------- |
| Curious newcomer             | «Hva er SBSK?» on the front page's hero | What the club is, who comes, when and where, the cost |
| Someone thinking of joining  | The menu, or a friend's link            | Is this for me? How do I become a member?             |
| Partner, press, municipality | The menu or the footer                  | Who runs the club and how to reach them               |

The front page's hero sends every guest here with «Hva er SBSK?». So this page answers that
question first, and then hands the reader to the page that acts on it (calendar, Bli medlem,
Kontakt oss). It is a short page: one story, one fact card, one board.

## 2. What is wrong with today's page

1. **A stock photo is the hero.** The bundled shelf photo is not our club, and it takes 384 px
   before the title. It looks like no other page in the new design.
2. **Two navy boxes say «Om …» in a row.** The club text and the board are the same dark box
   twice, with nothing that tells a guest when or where to come.
3. **The fallback text is lorem ipsum.** Sanity has an `aboutPage` with only a placeholder intro
   («Litt om klubben her.») and no body, so the live page shows lorem ipsum under it.
4. **The fallback board is made up.** With no `boardMember` documents the page shows six famous
   writers as the board. Sanity has one member today, so the live page shows one card.
5. **Board cards are orange half-photo boxes** at a fixed 2:1 that clamp the bio, in the old
   flat style.

## 3. Decisions

1. **Title band, same as `/kalender`, `/innlegg` and `/våre-spill`.** The shared
   `PageTitleBand`: «Om klubben» (Studio: «Tittel - Om klubben») in poster size, the intro
   (Studio: «Ingress - Om klubben») as the band's sentence.
2. **No illustrated header art on this page.** The UX call: an about page earns trust with
   real people and real places. A painted fan of cards would say nothing a guest cannot guess,
   and it would push the facts below the fold on a phone. Brettspill needed art because its band
   is otherwise a word; here the band carries the club's own photo when the Studio has one.
3. **The Studio photo is a polaroid on the band.** When «Bilde» is set, it sits on the right of
   the band on a wide screen (tilted print, `Polaroid`), and under the intro on a phone. The
   photo credit («Bildekilde») is the polaroid's caption, as a link. With no Studio photo the band
   is plain, like `/innlegg`. The stock shelf photo is not used: it is not our club.
4. **Fact card first, then the story.** Right under the band a cream `InfoCard`, «Kort
   fortalt», spans the content width and answers the newcomer's questions in four columns:
   Spillkvelder, Sted, Medlemskap, Kontakt (2 × 2 on a tablet, stacked on a phone). Each links on
   to the page that owns the details (calendar, Bli medlem, Kontakt oss), so prices and dates are
   not repeated here. The body text (Studio: «Brødtekst - Om klubben») follows at reading width.
   A first build put the card in a sidebar beside the story; with two short paragraphs that left
   a tall empty gap, so the card went full width.
5. **One source for the game-night facts.** «Annenhver torsdag fra klokka 17 på Byhaugkafeen»
   was written into `NewcomerPath`. It moves to `src/utils/clubFacts.ts` and both read it, so the
   front page and Om oss cannot drift apart.
6. **No lorem ipsum.** With no body in the Studio, the new page shows a short honest text built
   only from facts the site already states (spillkvelder, Byhaugkafeen, rules explained at the
   table, Board Game Masters, Outland discount). Martin or the board should still write the real
   text in the Studio.
7. **The board is a cream band of people, not orange boxes.** `SectionHeading` («Styret»,
   with Studio «Tittel - Om styret» as the title), then the intro on the left and the members on
   the right as rows: a square portrait (or initials), name, role and the whole bio. On a phone
   the rows follow the intro. Sanity has one member today; a grid would leave her card as a lone
   box in an empty row, while beside the intro it balances, and eight still read as a list.
8. **No made-up board.** With no `boardMember` documents the new page shows the board intro
   only. The six writers stay only on the live page. The contact links live once, in the fact
   card, not again under the board.
9. **No extra «Bli medlem» band at the end.** The fact card already links to it; the front page
   and the header carry it too. A third call to action would be duplicated info.

## 4. States

- **No `aboutPage` document:** the fallback title, intro and story show.
- **Placeholder intro in the Studio:** shown as written. The Studio wins, as on every page.
- **No board members:** the board intro, no list.
- **Sanity failed:** the same as no document. A visitor never sees an empty page.

## 5. Rules kept

- Mobile first; no horizontal page scroll at 320 px.
- Dark mode by `dark:` only. The fact card stays cream with navy ink; the board band is cream in
  light mode and navy in dark mode, as `NewcomerPath` on the front page.
- No hover effects on this page except links, which underline only under a real pointer.
- Norwegian only: the Studio fields are Norwegian, so no NO/EN toggle here, as today.
- Accessibility: one `h1` (the band); `h2` for «Kort fortalt» and the board; `h3` per member.
  Portraits are decorative (`alt=""`), since the name is the heading beside them.
- Studio fields unchanged: every `aboutPage` and `boardMember` field still shows, so the schema,
  the query helpers and the loader are untouched.
- Shared parts in `src/components/ui/`: `PersonCard` (new, the board row), and the existing
  `PageTitleBand`, `Polaroid`, `InfoCard`, `SectionHeading`, `TextLink`, `Avatar`.
