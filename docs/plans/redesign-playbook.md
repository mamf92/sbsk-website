# Redesign playbook — one run per page set

How a page set moves into the new design (the `/redesign/` preview, behind `redesignEnabled`).
Run it unchanged on every set, so each gets the same review, the same reflection and the same
look. Distilled from the runs that shipped: front page and calendar (#359–#376), Innlegg (#379),
Brettspill (#382), Om oss (#383), Kontakt oss and «Meldinger» (#384/#385), and the member
portal (this file's first run), the board portal (#394) and the footer (the first shell run,
`redesign-footer.md`).

A **page set** is the pages one reader moves between in one sitting (Min side and its tabs;
Kontakt oss and its receipt). One run = one plan file, one PR, one screenshot folder.

## 0. Run types

- **Page run.** A page set, as above. It sits behind `redesignEnabled` until the flag flips.
- **Shell run.** The pieces every page wears: `Header`, `Footer`, and the error and 404 pages
  (`RouteError`, `NotFound`). Differences from a page run:
  - Screenshot the piece on one host page (`/om-oss` works), on both builds: the MVP at the root
    (`live` column) and `/v2/` (`v2` column). Every flag that hides a link in the piece shows up
    as the difference between the two.
  - Keep every link and its target. A shell run changes the look, not the site map. If a link
    looks wrong, name it in the plan as a question for Martin.
  - Keep the MVP rule: the root shows no sign-in, member or app links. Gate each by its flag
    in `src/utils/featureFlags.ts`, never by path.
  - Check the piece against every surface it can touch: a white page, a dotted navy band, the
    dark page. A shell piece needs its own edge (the footer's orange rule).
  - Check the loading state too (a slow connection on a phone): the footer must stay below the
    fold until the page has content.
  - Decide in the plan whether the header and footer must change together. Change only the one
    the review finds wrong, and say so.
  - The e2e smoke suite renders the shell on every spec, so run `npm run test:e2e`.

## 1. Inputs — read these before drawing anything

1. **The pages as they are.** Every route in the set, its loader and its sections. Take the
   _before_ screenshots (step 5's harness) so the review is about pixels, not memory.
2. **What was planned for them.** The phase plan in `docs/plans/` (e.g. `phase-3-members.md`),
   `plans/design-map.md` and the mockups in the project files (`mockups/v3-creative/` and its
   `RATIONALE.md`). Ideas that were parked there are candidates for this run.
3. **The design rules.** `docs/DESIGN_LANGUAGE.md` (the round 3 sections at the end),
   `docs/IMAGE_DESIGN_LANGUAGE.md`, and section 3 below.
4. **The rules that do not bend.** `docs/plans/SECURITY_AND_RELIABILITY.md`, `docs/plans/gdpr.md`,
   `docs/plans/i18n.md`, and `CLAUDE.md`.
5. **What the earlier runs decided.** The other `docs/plans/redesign-*.md` files. Reuse their
   answers; do not reopen them.

## 2. Steps

1. **Readers.** A table: who arrives, from where, and what they want first. Two to four rows.
2. **Review.** Number what is wrong with today's pages, each with the evidence (a screenshot, a
   count, a measurement). Check it against section 3 first.
3. **Reflect.** For each problem, the decision and _why_. Name the option you rejected when it
   was tempting. Pull in the parked ideas from the inputs, and say which you built and which you
   left, with the reason. This becomes `docs/plans/redesign-<set>.md` (sections: readers, what
   is wrong, decisions, states, rules kept), written **before** the build and marked built after.
4. **Art, only if it earns its place.** A page whose band is otherwise just a word may get
   text-free art in the house style (gpt-image, prompt from `IMAGE_DESIGN_LANGUAGE.md`, painted
   on navy `#002F5F`, exported as WebP under 100 KB). An about page or a form does not. Strip a
   stray leading `s` from `OPENAI_API_KEY` in the script if the call fails with 401.
5. **Build.** Behind `redesignEnabled` in `src/main.tsx`; the live page stays until the flag
   flips. Sections compose `src/components/ui/` only. A new shared piece goes to `ui/` with a
   test (the `sbsk-component` skill). Colours, shadows and sizes from `@theme` tokens; nothing
   hardcoded. Logic shared with the live page is extracted, not copied.
6. **Screenshots.** Light and dark, desktop (1440) and phone (390), of every route and every
   state worth seeing (empty, error, signed in and out). Use the e2e stubs
   (`e2e/fixtures/sanity.ts`, `e2e/fixtures/supabase.ts`) in a throwaway spec, never committed.
   Save them to the project files under `<set>-redesign/`, before and after.
7. **Check.** Run the two designer runthroughs (section 2b) on every screenshot, and check
   it against section 3. Fix before going on. Then:
   axe (`e2e/redesign/a11y.spec.ts` gets the new routes), keyboard path, focus visible, one
   `h1`, touch targets ≥ 44 px, no horizontal scroll at 320 px, hover only under a real pointer.
8. **Languages.** If the pages have no CMS text, translate them in their own i18n namespace,
   add the routes to `isTranslatedPath`, mount `useTranslatedContent()` in the real content (not
   the error states). Pages with Norwegian-only CMS text stay Norwegian and say so in the plan.
9. **Security and privacy.** No change to `admin_session()` / aal2, RLS or the security tests.
   Any new personal data follows the GDPR rule (inventory, export, erase, retention) in the
   same PR. Nothing personal in the repo (migrations included). Database changes only as a
   migration file, applied by `migrate.yml` after merge; never through the MCP.
10. **Tests.** Unit tests for each new component and page; an e2e spec in `e2e/redesign/`; the
    old page's tests still pass. `npm run lint`, `npm run test`, `npm run build`, and
    `npm run test:e2e` when routes or the shell changed.
11. **Self-review.** Read the whole diff once as a reviewer: copy against the Norwegian style
    (plain, short, same word for the same thing), duplicated info, dead code, a11y names.
12. **Ship.** One PR (template, attribution lines, `Refs`/`Closes` rule), screenshots folder
    named in the body. Merge on green per the steward skill; read bot review findings first.
    Then update `docs/DESIGN_LANGUAGE.md` with any new shared piece and save the run's
    decisions to project memory.

## 2b. Designer runthroughs

Two passes over the after screenshots, in this order, at step 7. Write what each pass found in
the plan's «Runthroughs» section, and fix it before you ship. A pass with no findings says so.

**UX pass — readers, flow, copy.**

- [ ] Each reader in the step 1 table finds what they want first within one screen.
- [ ] The order on the page follows the order the readers need it.
- [ ] Each fact appears once. A link points to the page that owns the fact.
- [ ] Each link and button says where it goes or what it does. No «Klikk her».
- [ ] Copy is plain Norwegian: short sentences, the club's own words, the same word for the
      same thing. No English left on a Norwegian page.
- [ ] Nothing the reader cannot use is shown (a hidden feature's button, an empty heading).
- [ ] Empty, error and signed-out states have honest copy.

**UI pass — tokens, spacing, dark mode, accessibility, one button size.**

- [ ] Colours, shadows and sizes come from `@theme` tokens. No hex value in a class.
- [ ] Spacing comes from the scale. No gap larger than the band's own padding.
- [ ] No box inside a box of the same colour family. No lone half-width box.
- [ ] Dark mode: every text and control is readable, set by `dark:` or `surface-*` only.
- [ ] One button size per row, on the control scale. Icon buttons are `IconButton`.
- [ ] Hover only under a real pointer. Nothing important appears on hover alone.
- [ ] One `h1` per page. Headings in order. Every control has a name.
- [ ] Focus is visible on every control. Touch targets are at least 44 px.
- [ ] No horizontal scroll at 320 px.

## 3. Design rules (Martin's taste, from the earlier runs)

- **No big whitespace** between sections. Bands sit edge to edge; spacing comes from the scale.
- **No half-width lone boxes.** If one box would sit alone in a row, it spans the row, or it
  sits beside something that balances it (Om oss: the board beside its intro).
- **Say it once.** One place for each fact (the Brettspill discount went from 17 cards to one
  note). Link to the page that owns a fact instead of repeating it.
- **No fake loading.** No «Last inn flere» when everything is already loaded.
- **One button scale.** `Button` sizes `xs/sm/md/lg` on the control height scale; one size per
  row. `lg` for a form's submit, `sm` in dense lists.
- **Icon buttons** are square, with a square hover box and a hard shadow (`IconButton`).
- **No hover effects on touch.** Hover styles only through the pointer-only variant; nothing
  important hides behind hover.
- **The round 3 look.** Navy band with `dot-pattern` for the page title (`PageTitleBand`), cream
  paper (`bg-cream`) on hard offset shadows (`shadow-3`/`shadow-4`), small tilts for things that
  are «pinned» (`tilt-*`), `Eyebrow` and `SectionHeading` for titles. Dark mode by `dark:` only.
- **Plain Norwegian.** Short sentences, the club's own words («Meld deg på», «Min side»), no
  invented facts. If content is missing, say so honestly rather than fill it with lorem ipsum.
- **Real content first.** Studio content wins over bundled fallbacks, always.

## 4. Output checklist

- [ ] `docs/plans/redesign-<set>.md`: readers, what is wrong, decisions, states, rules kept
- [ ] Built behind `redesignEnabled`; live pages unchanged
- [ ] Shared pieces in `src/components/ui/` with tests; tokens only
- [ ] Before/after screenshots, light/dark, desktop/phone, in project files `<set>-redesign/`
- [ ] UX and UI runthroughs done (section 2b), findings in the plan
- [ ] Every screenshot checked against section 3
- [ ] a11y: axe scan, one `h1`, names, focus, 44 px targets, 320 px width
- [ ] NO/EN done, or the reason it stays Norwegian written in the plan
- [ ] Security and GDPR rules kept; no personal data in the repo
- [ ] Unit + e2e tests; lint, test, build green
- [ ] Self-review pass done
- [ ] PR with attribution, merged on green; `DESIGN_LANGUAGE.md` and memory updated
