# Styreportalen in the new design — UI and UX plan

Status: **built** (7 Dec 2026), behind `redesignEnabled` like the rest of the `/redesign/`
preview. Second run of `docs/plans/redesign-playbook.md`. Covers the board portal
(`/styreportal` and its tabs Oversikt, Meldinger, Medlemmer, Innsjekk) and the account pages
the member portal run left out: `/glemt-passord`, `/nytt-passord`, `/to-faktor` and
`/to-faktor/oppsett`. Before and after screenshots: project files `board-portal-redesign/`.

## 1. Who comes, and what they want

| Reader                      | Arrives from                          | Wants first                                                  |
| --------------------------- | ------------------------------------- | ------------------------------------------------------------ |
| Board member, weekly look   | «Styreportal» in the profile menu     | Is anything waiting on us? New messages, applications, dues. |
| Treasurer                   | The overview's «Ikke betalt» number   | Who has not paid, tick the ones who did, remind the rest.    |
| Board member at the door    | A bookmark on the phone               | Tonight's event, the scanner and the search, no scrolling.   |
| Event organiser             | The overview                          | Who signed up for the next events.                           |
| Board member giving a badge | After a game night someone taught     | Give «Spillforklarer» to the right people in a few taps.     |
| Member who forgot password  | «Glemt passord?» on the sign-in sheet | Get the link, set a new password, back in.                   |
| New board member            | First sign-in                         | Understand and set up the code app, once.                    |

## 2. What is wrong with today's pages

1. **The band is Min side's old one.** Tall empty stat tiles with the admin's _own_ check-ins
   and sign-ups (0 and 0 in the screenshots). The board portal is about the club, and the
   admin's own numbers already live on Min side: said twice, and the wrong thing first.
2. **Nothing says what is waiting.** New messages are one line inside a panel; open
   applications and unpaid dues are only visible after opening Medlemmer.
3. **Everything is the same navy box.** Events, messages, members and the poster prompt are
   four `Panel`s; the poster prompt is a full form that makes the right column twice as tall as
   the left and leaves a navy hole under the events.
4. **The member rows are a wall of buttons.** Four buttons in three colours on every row
   (Rediger, Marker som betalt, Merker, Deaktiver), at `xs` while the toolbar is `sm`.
5. **Badges can only be given one member at a time**, from a checkbox list with no art. After
   a game night where three people taught games, that is three dialogs.
6. **The door page wastes the top of the phone.** The band and two tall tiles push the search
   below the fold; the guest buttons are two navy blocks.
7. **The account pages are navy boxes on white**, unlike the sign-in sheet one click away,
   and Norwegian only although `/login` is translated.

## 3. Decisions

1. **The band carries the club, not me.** Navy with dots like every new page title.
   «Styreportal» eyebrow, «Hei, Ingrid!», and two actions: «Innholdsredigering» (Studio) and
   «Min side» (where the admin's own profile, card and numbers live; «Rediger profil» is not
   repeated here). Under it one hairline row of what is waiting, each a link into the tab that
   handles it: **Nye meldinger**, **Søknader**, **Ikke betalt {år}**, **Aktive medlemmer**. A
   number that needs action and is not zero gets the orange accent. Rejected: Min side's card
   picture on the right; the board does not need its own card in the board portal.
2. **Same four tabs**, same URLs: Oversikt, Meldinger (with the new count), Medlemmer,
   Innsjekk.
3. **Oversikt: events on the left, messages and tools on the right.** Upcoming events are rows
   with the calendar's `DateStamp`, title, time and place, the faces and count of who is
   coming, «Påmeldte» to open the list, and «Innsjekk». The first event is open. Right: the
   newest open messages as a cream note (the count is on the band; the note lists who), then
   «Gi et merke», then «Lag plakat».
4. **«Gi et merke» (new).** The board-given badges (Hjelpende hånd, Styreverv, Spillforklarer) as medals with their art. Pick one,
   tick the members who earned it (search, active members only, those who already have it are
   marked), save once. Uses `set_manual_badges` per member, which ignores a badge already
   held, so a retry is safe. Taking a badge back stays in the member's own dialog.
5. **«Lag plakat» moves into a dialog.** The poster prompt is a once-a-month tool; a short card
   with one button opens today's form unchanged.
6. **Medlemmer: one primary action per row.** Each row: name, email and phone, tags (Betalt /
   Ikke betalt, Styret, Ingen konto, Deaktivert). Actions are `sm`: «Marker betalt» (only when
   unpaid), «Merker», «Rediger», and «Deaktiver»/«Aktiver» last as a quiet outline button. All four are
   the same size and only the payment tick is orange. Rejected: moving «Deaktiver» into the
   edit dialog, which is shared with «Legg til medlem». Applications sit on top as a cream
   note while any wait.
7. **Innsjekk is door mode.** The band shrinks to one line on `/styreportal/innsjekk/*` (no
   numbers row), so the scanner and search are above the fold on a 390 px phone. The two tall
   tiles become one hairline row: «Sjekket inn», «Gjester» with square − and + buttons. The
   list page shows today's and this week's events as `DateStamp` rows.
8. **Meldinger keeps its inbox** (built in the new look in #384); only the band above changes.
9. **Account pages are paper on a band**, like `/login`: title and a line on the band, the form
   on a cream sheet. `/to-faktor/oppsett` puts the three steps on the band and the QR code,
   key and code field on the sheet. The forms and their calls are today's.
10. **Languages.** `/glemt-passord`, `/nytt-passord`, `/to-faktor` and `/to-faktor/oppsett`
    join `isTranslatedPath` and get English in the `member` namespace: members reach them from
    the translated sign-in. **The board portal stays Norwegian**: the board works in Norwegian,
    everything it produces is Norwegian (payment reminder, welcome email, poster prompt, CSV),
    and its dialogs and inbox would otherwise be half translated. Revisit if an English-speaking
    board member joins.
11. **No new art.** Image credits are used up; the badge medals reuse the 14 existing pieces.

## 4. States

- **Payment status could not be read:** no «Ikke betalt» number on the band (a wrong zero is
  worse than none); the members tab says so as today.
- **Messages or applications could not be read:** that number shows «–».
- **No events ahead:** one line and a link to the calendar in Studio.
- **No open messages:** the note says «Ingen åpne meldinger» in one line.
- **Badge save fails for some members:** the dialog names who failed and keeps them ticked.
- **Expired reset link:** the sheet says so and links to «Send ny lenke».

## 5. Rules kept

- Security: no change to `requireAdminSession`, `admin_session()`/aal2, RLS or RPCs. Every new
  read in the band loader runs after the admin gate. No new personal data; no migration.
- Live pages unchanged: the old shell, overview and account pages render without the flag.
- Mobile first, no horizontal scroll at 320 px, dark mode by `dark:` only, hover only under a
  real pointer, one `h1` (the band), 44 px targets on the door page.
- Shared pieces in `src/components/ui/`: `HairlineStats` (the band's number row, now also used
  by Min side) and `AuthSheet` (paper on a band for the account pages).

## 6. Polish pass (8 Dec 2026)

Martin: «do a polish pass, but … this is an internal tool, so we might not need the same
playfulness and pop as the member facing pages». Calmer and denser; no art, no new features,
still Norwegian only. Shots: project files `board-portal-polish/` (before, after).

1. **The band has a focal point.** `HairlineStats focus`: a number that waits on the board and
   is not zero is lit (paler navy, orange rule on top); a waiting zero is dimmed. The big
   initials avatar goes (the band is the club, decision 1) and the greeting drops from
   `display` to `h1`. Rejected: the next event as a ticket on the band, which would repeat the
   first event row on Oversikt.
2. **Oversikt ends level.** «Lag plakat» becomes a slim strip under the events; the right
   column is two cream notes, «Meldinger» and «Gi et merke». Section titles at `h2` size
   (`SectionHeading compact`). Rejected: a sticky right column, which hides the imbalance
   instead of fixing it.
3. **«Gi et merke» is boxed** like the messages note, the medals under a hairline.
4. **Medlemmer rows are calm.** A face, the name with quiet outline tags (Styret, Ingen konto,
   Deaktivert), contact under it, payment as plain text in its own column («Ikke betalt» in
   muted ink, «✓ Betalt 2026» in green), then at most one button («Marker betalt», outline)
   beside «Mer». «Mer» (`ActionMenu`) holds Rediger, Merker and Deaktiver/Aktiver, the last
   after a separator. Unpaid is the normal state early in a season, so it no longer gets an
   orange tag on every row; the band's number and the filter carry it.
