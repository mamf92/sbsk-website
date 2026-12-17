# Kontakt oss in the new design — UI and UX plan

Status: **built** (1 Dec 2026), migration `20261201130000_contact_inbox.sql`. Covers `/kontakt-oss` and the backend it writes to. Run 1 of
2; run 2 is the board's side, `docs/plans/board-inbox.md`. Built behind `redesignEnabled` like
the rest of the `/redesign/` preview; the form itself stays behind `contactFormEnabled` until
Martin turns it on (see section 7).

This plan replaces the delivery part of `phase-4-contact-form.md` for now: no email is sent
yet. The message is stored, and the board reads it in the Styreportal. Email comes later
through the seam in `board-inbox.md` section 6.

## 1. Who writes, and what they want

| Writer                        | Arrives from                   | Wants                                               |
| ----------------------------- | ------------------------------ | --------------------------------------------------- |
| Newcomer with a question      | Menu, footer, Om oss fact card | A quick answer: when, where, cost, do I bring games |
| Someone who wants to join     | Menu, or a friend              | To become a member                                  |
| Partner, shop, press, venue   | Menu or footer                 | The right person in the board, and a reply          |
| Member with a practical issue | Menu                           | Fix a payment, a name, a lost card                  |

Most questions already have an answer on the site. So the page answers them first, and the form
is for everything else.

## 2. What is wrong with today's page

1. **It is the old navy box.** A lone `max-w-form` box in the middle of a white page. It looks
   like no page in the new design.
2. **Nothing says what happens next.** «Vi svarer så fort vi kan» is the only hint. The writer
   does not know who reads it, where the answer comes, or how long it takes.
3. **Every question becomes a message.** «Når er neste spillkveld?» and «Hvordan blir jeg
   medlem?» have answers on the site, but the page does not point to them.
4. **The board cannot sort what arrives.** No topic, so a sponsor offer and a lost card look
   the same in the inbox.
5. **Anyone can write straight to the table.** The anon insert policy skips the honeypot and
   has no rate limit (security plan, gap list).

## 3. Decisions

1. **Paper on a band, same as `/bli-medlem`.** Navy band with the dot pattern. Left: the
   `Eyebrow` «Kontakt oss», the title «Spør oss om hva som helst», one sentence on who answers
   and how fast. Right: the form on a cream sheet (`bg-cream`, `shadow-4`). The two pages a
   guest acts on look the same.
2. **Quick answers before the form, on the left.** «Kanskje svaret er her» lists three links
   with one-line answers: «Når og hvor spiller dere?» → «Annenhver torsdag fra klokka 17 på
   Byhaugkafeen.» → `/kalender`; «Hvordan blir jeg medlem?» → `/bli-medlem`; «Må jeg kunne
   spillene?» → «Nei, noen forklarer reglene ved bordet.» → `/om-oss`.
   Then «Andre måter å nå oss på»: the club email, the Facebook group, and «Stikk innom en
   spillkveld». Facts come from `src/utils/clubFacts.ts` and `src/utils/contact.ts`, so they
   cannot drift.
3. **One optional topic, as four chips.** «Hva gjelder det?»: Medlemskap, Arrangement,
   Samarbeid, Annet. A radio group styled as chips, nothing chosen by default. No choice is
   stored as «Annet». The board uses it to sort and to fill the reply subject.
4. **Medlemskap points to the shortcut.** Picking «Medlemskap» shows a short note under the
   chips: «Vil du bli medlem? Det går raskest med innmeldingen.» with a link. The writer can
   still send the message.
5. **Three fields, nothing more.** Navn, E-post (hint: «Vi svarer hit.»), Melding (counter
   «0 / 2000» that only shows from 1 800). No phone, no subject line: the topic is the subject.
6. **One line says what happens next, above the button.** «Styret leser meldingen og svarer på
   e-post, vanligvis innen en uke. Vi lagrer den i inntil 12 måneder.» with the
   personvernerklæring link. Then «Send melding», full width, `size="lg"`.
7. **The sheet turns into a receipt.** After sending: «Takk, Kari!», the `StepStrip` at step 2
   of «Sendt → Styret leser → Svar på e-post», and «Vi svarer til kari@eksempel.no. Sjekk
   søppelposten om du ikke hører noe innen en uke.» A text link «Send en ny melding» resets
   the form.
8. **Errors say what to do.** Field errors on submit, cleared as the field changes (as today).
   Too many messages: «Du har sendt flere meldinger på kort tid. Prøv igjen om en time, eller
   send en e-post til …». Anything else: the generic error with the club email as the way out.
   The typed message is never cleared on an error.
9. **Norwegian and English.** The page has no CMS text, so it is fully translated in a new
   `contact` namespace. `/kontakt-oss` joins `isTranslatedPath`, so the toggle shows. The
   locale is stored with the message, so the board sees which language to answer in.
10. **Phone order: title, form, quick answers.** On a phone the form comes right after the
    title and the one sentence, so a writer who knows what they want does not scroll past the
    answers. Quick answers and other ways follow the form.

## 4. Backend

One migration, `…_contact_inbox.sql` (shared with `board-inbox.md`). Public side:

- **The browser no longer inserts into the table.** Drop the policy «Anyone can send a contact
  message» and revoke insert from `anon`, `authenticated`.
- **One door: `public.submit_contact_message(name, email, message, topic, locale, website,
elapsed_ms)`**, `SECURITY DEFINER`, executable by `anon` and `authenticated`. In order:
  1. Honeypot `website` not empty, or `elapsed_ms < 3000` (form filled faster than a person
     can): return without storing. The caller sees the same success.
  2. Validate: trimmed name 1–200, email regex and ≤ 320, message 1–2000, topic in the enum,
     locale `nb`/`en`. Fail → `invalid_input`.
  3. Rate limit, counted on the table: 3 per sender in 10 minutes, 10 per sender per day,
     5 per email address per day, 100 site-wide per day. Over → `rate_limited`. The sender
     key is a SHA-256 of the client IP, the day and a random salt made in the migration and
     kept in a table no role can read. The raw IP is never stored.
  4. Insert with `status = 'new'`. Store `sender_user_id = auth.uid()` when signed in.
- **Why not an Edge Function now:** the old plan needed one to hold the email and captcha
  secrets. With no email yet, a database function gives the same server-side checks with no
  function to deploy and no new CSP host. The email sender is added as an Edge Function later
  without changing this function (`board-inbox.md` section 6).

Client: `src/supabase/queryHelpers/createContactMessage.ts` calls the RPC and maps
`rate_limited` to its own error class. `src/schemas/contact.ts` gets the topic, an upper bound
of 2000, and localised messages.

## 5. Security and privacy

- No HTML anywhere: the message is plain text, rendered as text with `whitespace-pre-line`.
- Server-side validation mirrors the Zod schema, so a direct RPC call cannot store more than
  the form can.
- Spam: honeypot + time check + rate limits. **Risk:** the IP comes from request headers. A
  bot that forges headers gets past the per-sender limit, but not the per-email and site-wide
  ones. Cloudflare Turnstile (security plan D13) is the next step when the form goes live; it
  needs Martin's Cloudflare keys.
- Retention: 12 months, as today, through `run_retention()`. GDPR export and erasure already
  match `contact_messages` by email; they now also cover the notes (`board-inbox.md`).
- No personal data in the migration file.

## 6. States

- **Form flag off:** the left column as above; the sheet says «Send oss en e-post» with the club
  address as a button. No dead form.
- **Sending:** button shows its loading state; fields disabled.
- **Sent:** receipt (decision 7).
- **Rate limited / failed:** alert in the sheet, fields kept (decision 8).

## 7. Rules kept

- Mobile first; no horizontal scroll at 320 px. Dark mode by `dark:` only; the sheet stays
  cream with navy ink in both themes, as on Bli medlem.
- Shared parts from `src/components/ui/`: `Eyebrow`, `StepStrip`, `Input`, `Textarea`,
  `Button`, `Alert`, `TextLink`. New: `ChoiceChips` (a radio group drawn as chips), reused by
  the inbox filters if it fits.
- One `h1`; the sheet title is `h2`.
- **Turning it on is Martin's call:** with no email yet, the board only sees a message when
  someone opens the Styreportal. The tab badge helps, but nobody is notified.
