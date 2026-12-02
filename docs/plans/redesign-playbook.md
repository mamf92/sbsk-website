# Redesign playbook — one run per page set

How a page set moves into the new design (the `/redesign/` preview, behind `redesignEnabled`).
Run it unchanged on every set, so each gets the same review, the same reflection and the same
look. Distilled from the runs that shipped: front page and calendar (#359–#376), Innlegg (#379),
Brettspill (#382), Om oss (#383), Kontakt oss and «Meldinger» (#384/#385), and the member
portal (this file's first run).

A **page set** is the pages one reader moves between in one sitting (Min side and its tabs;
Kontakt oss and its receipt). One run = one plan file, one PR, one screenshot folder.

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
7. **Check.** Look at every screenshot against section 3 and fix before going on. Then:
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
- [ ] Every screenshot checked against section 3
- [ ] a11y: axe scan, one `h1`, names, focus, 44 px targets, 320 px width
- [ ] NO/EN done, or the reason it stays Norwegian written in the plan
- [ ] Security and GDPR rules kept; no personal data in the repo
- [ ] Unit + e2e tests; lint, test, build green
- [ ] Self-review pass done
- [ ] PR with attribution, merged on green; `DESIGN_LANGUAGE.md` and memory updated
