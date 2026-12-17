# Innlegg in the new design — UI and UX plan

Status: **built** (30 Nov 2026), behind `redesignEnabled` like the rest of the `/redesign/`
preview. Covers `/innlegg` (all posts) and `/innlegg/:slug` (one post). The live site keeps
today's pages until the flag is turned on there.

## 1. Who reads it, and what they want

| Reader                 | Arrives from                              | Wants                                                    |
| ---------------------- | ----------------------------------------- | -------------------------------------------------------- |
| Member or regular      | «Alle innlegg» on Oppslagstavla           | What is new since last time. Then back to the calendar.  |
| Guest from Facebook    | A shared link to one post                 | Read that post. Maybe see what else the club does.       |
| Someone after a report | A search engine, or memory of «that post» | Find one post by name or kind (a spillkveld report, BGM) |

Posts are few: 7 today, about 10 a year. Most have a subtitle, half have photos, a few have
link buttons. The page must look good with 3 posts and still work with 100.

## 2. Decisions

**List page (`/innlegg`)**

1. **Title band, same as `/kalender`.** Navy band with dot pattern, «Innlegg» in poster size and
   one sentence. The band component becomes shared (`PageTitleBand`), not calendar-only.
2. **The newest post leads.** It is a wide card: photo, category, date, title, subtitle and a
   short excerpt with «Les hele». It answers «what is new?» without a click. The lead shows only
   with no filter and no search, so a filtered list is a plain, honest list.
3. **The rest is a list of rows, grouped by year.** Each row: square photo, category and date,
   title, subtitle. Rows scan faster than a card grid and never leave a lone half-width card.
   Year groups, not months: with 10 posts a year, month groups put one post under each divider.
4. **One filter row: category chips and a search field.** No sort menu: newest first is the only
   order anyone uses. Filter and search live in the URL (`?kategori=`, `?q=`), as on
   `/kalender/alle`, so a link can open a filtered list.
5. **All posts at once.** No «Last inn flere»: the loader already caps at 100, and a button
   that reveals what is already loaded is fake loading.
6. **Category colour is the same everywhere.** The pin colour on Oppslagstavla (`POST_CATEGORY`)
   colours the category square on the rows. A post without a photo shows that colour with the
   dice, so the column of thumbnails never has gaps.
7. **«Ny» for members.** The same per-device mark as Oppslagstavla (`useUnreadPosts`).

**Post page (`/innlegg/:slug`)**

8. **Hero like an event page.** The same navy band (`EventHeroBand`): «← Alle innlegg»,
   category tag, date, title and subtitle. No picture in the hero: the first photo already
   opens the article, and showing it twice is duplicated info.
9. **Article in reading width, «Flere innlegg» beside it.** The text keeps a 68-character
   measure, as on the event page. The column beside it lists the 3 newest other posts as compact
   rows, so a guest from Facebook has a next step. On a phone it follows the article.
10. **Links and related event at the end of the article.** Link buttons keep their `Button`
    size (`md`); «Les om <arrangement>» is a `TextLink`.

**States**

11. **Sanity failed** says so («Vi fikk ikke hentet innleggene akkurat nå»), never «no posts».
12. **No posts yet** says the club has not posted yet and links to the calendar.
13. **No hits** shows the count, «Ingen innlegg passer», and «Nullstill».

## 3. Rules kept

- Mobile first: one column on a phone, filter chips scroll sideways, no horizontal page scroll
  at 320 px.
- Dark mode by `dark:` only. Cards are white with navy ink in light mode, navy with white ink
  and a white hairline in dark mode, on the shared hard shadow (`--shadow-2`).
- Hover only under a real pointer (the shared `hover` variant), `lift-card` on rows.
- Language: post text is Norwegian-only in Sanity, so these pages are not translated routes and
  the NO/EN toggle stays hidden on them, as today.
- Accessibility: one `h1` per page, rows are single links with the title as the link name,
  chips are toggle buttons with `aria-pressed`, the result count is a `status`.
- Shared parts in `src/components/ui/`: `PageTitleBand`, `PostCard` (lead, row and compact).
