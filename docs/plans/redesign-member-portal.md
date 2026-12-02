# Min side in the new design — UI and UX plan

Status: **built** (2 Dec 2026), behind `redesignEnabled` like the rest of the `/redesign/`
preview. First run of `docs/plans/redesign-playbook.md`. Covers the member portal: `/login`,
`/lag-medlemsprofil`, `/medlemsportal` and its tabs (Oversikt, Merker, Medlemskort,
Innstillinger). The member list is the board's (`/styreportal/medlemmer`), so it is not here.
The live site keeps today's pages until the flag is turned on there.

## 1. Who comes, and what they want

| Reader                      | Arrives from                         | Wants first                                               |
| --------------------------- | ------------------------------------ | --------------------------------------------------------- |
| Member before a game night  | «Min side» in the header, a bookmark | Am I signed up? Who else is coming? Sign up to something. |
| Member at the door          | Bookmark on the phone                | The QR code, fast, bright, no scrolling.                  |
| Member who likes collecting | The front page's «Dine merker»       | Which badges do I have, and how close is the next one?    |
| Member about to buy a game  | Brettspill, the footer               | The Outland discount code.                                |
| New member with an invite   | The welcome email                    | Make a login without a password, and land on Min side.    |
| Member tidying up           | Innstillinger                        | Password, who sees me, download or delete my data.        |

## 2. What is wrong with today's pages

1. **Every block is the same navy box.** Påmeldinger, forslag, merker, medlemskort and five
   settings panels are all `Panel`, so nothing stands out and the page looks like no other in the
   new design.
2. **The badges are a letter in a hexagon.** «F» for Første kast, «S» for Stamgjest. Progress is
   one grey line of text. Nothing makes a member want the next one.
3. **Stat tiles are tall empty boxes** (150 px for one digit) on the band.
4. **«Mine påmeldinger» is a lone half box** when the member has nothing, beside a fuller
   «Forslag til deg». Dates are small grey text, not the date stamps the calendar uses.
5. **The card tab is two half boxes**, and the left one is mostly empty navy.
6. **Settings are five boxes in a grid**, with the delete button in a full-width red block
   right under «Last ned mine data».
7. **Sign-in is a navy box on a white page**, unlike Bli medlem one click away.
8. **The discount code is only behind «Kjøp» on a game.** A member cannot simply look it up.
9. **Norwegian only.** The portal has no CMS text, so nothing stops it being translated.

## 3. Decisions

1. **The band carries who you are.** Navy with dots, like every new page title. Left: photo,
   «Min side», «Hei, Ingrid!» in display size, member since, bio, «Rediger profil». Right (wide
   screens): the membership card picture from Bli medlem and the front page, stamped «Betalt»
   when this season is paid, linking to the card tab. Under it, the member's numbers as one
   hairline row (innsjekk, påmeldt, merker) instead of three tall tiles.
2. **Four tabs: Oversikt, Merker, Medlemskort, Innstillinger.** Merker gets its own URL so the
   front page's «Alle merker» lands on it.
3. **Oversikt: the member's events on the left, the next badge and the benefits on the right.**
   Påmeldinger and Forslag are rows with the calendar's `DateStamp`, the title, time and place,
   how many are coming, and the same `RsvpButton` as the event pages («Påmeldt!» → «Meld av»).
   With no sign-ups the list says so in one line and the suggestions follow; no empty box.
4. **«Neste merke».** The automatic badge closest to done, with its art, what it takes, and a
   board track (the season-board idea from round 3): one space per step, filled up to where the
   member is, a meeple on the current space. More than 12 steps become a segmented bar.
5. **Badges become art.** Fourteen text-free illustrations in the house style (gpt-image-2,
   prompt in project files `member-portal-redesign/badge-art/`), one per badge, shown as round
   medals. Earned: full colour on an orange ring with a hard shadow. Locked: greyed art with an
   orange progress arc around it. Each opens a dialog with the large art, the text and the
   track. The 14 WebP files are 108 KB in all and load only on the portal.
6. **Manual badges are shown too, as «Gis av styret».** Today they are hidden until given. Seeing
   «Spillforklarer» is what makes a member offer to teach a game; the group says how to get one.
7. **Benefits once, on Oversikt.** A cream note: «15 % hos Outland», the code with a copy
   button, and a link to the shop. Not a tab: with one partner a «Fordeler» tab would be a lone
   box. When there are three partners, `src/content/memberBenefits.ts` grows into a tab.
8. **Medlemskort: the pass, straight and large.** A navy card with name, season, paid status and
   the QR on white, not tilted, so it scans. Beside it: the brightness tip, «Lag ny kode», and how
   to pay if this season is unpaid.
9. **Innstillinger as one list of rows**, heading and one line on the left, the control on the
   right: Synlighet (who sees me), Passord, Innlogging (sign out everywhere), Personvern, Dine
   data, Slett kontoen. «Slett kontoen min» is a plain danger button at the end of its own row,
   not a red block. «Rediger profil» lives only on the band: a second copy here said it twice.
10. **Sign-in and sign-up are paper on a band**, like Bli medlem and Kontakt oss: what Min side
    gives you and the card picture on the left, the form on a cream sheet on the right. The forms
    themselves are unchanged (same calls, same steps), only reframed.
11. **Norwegian and English.** A new `member` namespace; the routes join `isTranslatedPath`. Badge
    names and descriptions get English too. Server errors mapped by `errorMessage.ts` get English
    text as well.
12. **Not built in this run:** `/glemt-passord` and `/nytt-passord` keep today's look (a later run
    with the board portal); «Rekke» (months in a row) as a stat needs a new RPC.

## 4. States

- **Badges could not be read:** the band shows «–», Merker and «Neste merke» say so.
- **All automatic badges earned:** «Neste merke» says so and links to the collection.
- **Payment unknown:** no stamp, and the card says it could not check.
- **No events ahead:** one line and a link to the calendar.

## 5. Rules kept

- Mobile first; no horizontal scroll at 320 px. Dark mode by `dark:` only.
- Hover only under a real pointer (`RsvpButton`, links). Medals do not lift.
- Security: no change to RLS, RPCs, `requireMember` or the aal2 boundary. No new personal data.
  The discount code is already public in the bundle (`SPONSOR`).
- Accessibility: the axe scan found the active tab's orange text on white at 2.2:1. Fixed in
  `PortalTabs` (navy text, orange underline), so the live portals get it too. One `h1` (the band); medal art is decorative, the badge's name and state are its
  button's name; the board track is an image with «3 av 10» as its name.
- Shared pieces in `src/components/ui/`: `BadgeMedal`, `BoardTrack`, `MembershipPass`,
  `SettingsRow`, `CopyCode`.
