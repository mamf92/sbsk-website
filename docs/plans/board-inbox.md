# Meldinger — the board's inbox for Kontakt oss

Status: **built** (1 Dec 2026), migration `20261201130000_contact_inbox.sql`. Run 2 of 2; run 1 is the public form,
`docs/plans/redesign-contact-form.md`. Lives in the Styreportal (`/styreportal/meldinger`),
which is already live for the board, in today's portal look built from shared components.

Goal: a board of volunteers can see what is new, who has taken what, answer it, and finish it,
without a shared mailbox and without two people answering the same message.

## 1. Who uses it, and how

| Board member     | When                                  | Needs                                    |
| ---------------- | ------------------------------------- | ---------------------------------------- |
| The one on duty  | Opens the portal once or twice a week | What is new, take it, answer, done       |
| Any board member | Before a board meeting                | What is still open, and who has it       |
| Treasurer        | A payment question arrives            | Be handed the message by whoever saw it  |
| Chair            | A partner or press asks               | Find an old conversation by name or word |

Volume is small: tens of messages a month. So the inbox loads every message from the last 12
months at once and searches in the browser. No paging.

## 2. Statuses: three, plus spam

| Status        | Norwegian    | Meaning                        | Set by                      |
| ------------- | ------------ | ------------------------------ | --------------------------- |
| `new`         | Ny           | Nobody has taken it            | The form                    |
| `in_progress` | Under arbeid | A named board member has it    | «Jeg tar den» or «Gi til …» |
| `done`        | Ferdig       | Answered, or nothing to answer | «Merk som ferdig»           |
| `spam`        | Spam         | Hidden, deleted after 30 days  | «Spam»                      |

«Ferdig» is the archive: done messages leave the default view but stay searchable. «Gjenåpne»
puts one back to «Under arbeid». No separate «besvart» status: replying and finishing are one
step for this board (decision 6).

## 3. Decisions

1. **A tab «Meldinger» with a count.** `PortalTabs` gets an optional `count`; the tab reads
   «Meldinger 3» with the number on an orange pill when there are new messages. The overview
   gets a small panel «Meldinger»: the count of new ones, the newest three as one-line rows,
   and «Åpne innboksen →». This is the only notification until email (section 6) and push
   (phase 5) exist.
2. **List and reading pane side by side on a wide screen; one at a time on a phone.** Left:
   search, filter, list. Right: the open message. On a phone the list is the page, and a message
   opens at `/styreportal/meldinger/:id` with «← Alle meldinger» on top. Both widths use the same
   URL, so a link to a message can be shared on the board's chat.
3. **Four filters, as a `Segmented` control:** «Nye», «Mine», «Åpne» (new + under arbeid, the
   default), «Ferdige». Spam sits behind a text link under the list, «Vis spam (2)». Each
   filter shows its count.
4. **One list row says everything needed to choose:** a dot for new, the sender's name, the
   topic as a `Tag`, the first line of the message (one line, cut), the date («i dag 12:40»,
   «i går», «28. nov»), and the initials of the board member who has it. New rows are bold.
5. **«Jeg tar den» is the first button on a new message.** One tap sets it «Under arbeid» and
   puts the member's name on it. Taken messages show «Martin har denne» with «Gi til …», a
   `Dropdown` of the other admins, so the chair can hand a payment question to the treasurer.
6. **«Svar på e-post» opens the board member's own mail app.** A `mailto:` with the sender as
   recipient, «Sv: <topic> – Stavanger Brettspillklubb» as subject, and the message quoted.
   Back in the portal, a note asks «Sendte du svaret?» with «Ja, merk som ferdig». This is the
   seam: when the club's email service is connected, the same button opens a reply box in the
   pane and sends from the club address (section 6). The pane already leaves room for it.
7. **Internal notes under the message.** «Notat til styret» is a short text field; each note
   shows the author and the time. For «Ringte henne, ordnet» or «Venter på svar fra Outland».
   Notes are never sent to the sender. Plain text only.
8. **A short history line instead of a log page.** «Mottatt 1. des 12:40 · Martin tok den
   13:02 · Ferdig 2. des», built from the row's own timestamps. The audit log keeps the full
   record for the security plan.
9. **Search covers name, email and message,** in all statuses except spam, as you type. Matching
   words are not highlighted (keeps it simple).
10. **Delete is for GDPR requests, behind a confirm dialog.** «Slett» lives in a «Mer» menu with
    «Spam», not next to «Merk som ferdig», so it is never hit by mistake. Retention deletes the
    rest on its own.
11. **The sender's language is shown** as a small «EN» tag when the message came in English,
    so the board answers in English.

## 4. Data

In the same migration as the form (`…_contact_inbox.sql`):

```sql
create type public.contact_topic as enum ('membership', 'event', 'partnership', 'other');
create type public.contact_status as enum ('new', 'in_progress', 'done', 'spam');

alter table public.contact_messages
  add column topic public.contact_topic not null default 'other',
  add column locale text not null default 'nb' check (locale in ('nb', 'en')),
  add column status public.contact_status not null default 'new',
  add column assigned_to uuid references public.members (id) on delete set null,
  add column assigned_at timestamptz,
  add column done_at timestamptz,
  add column done_by uuid references public.members (id) on delete set null,
  add column sender_user_id uuid references auth.users (id) on delete set null,
  add column sender_key text;            -- salted daily hash of the IP; rate limit only

create table public.contact_message_notes (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.contact_messages (id) on delete cascade,
  author_id uuid references public.members (id) on delete set null,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
```

Access, all through `public.admin_session()` (aal2):

- `select` on both tables: admins at aal2 only.
- **No update or insert policy for the client.** Every change is a `SECURITY DEFINER` function
  that checks `admin_session()` first and takes the acting member from `auth.uid()`:
  `contact_take(id)`, `contact_assign(id, member_id)` (target must be an active admin),
  `contact_set_status(id, status)`, `contact_add_note(id, body)`. Each stamps its own
  timestamps, so the client cannot fake who did what or when.
- `delete` policy on `contact_messages` for admins at aal2. Notes go with it (cascade).
- The audit trigger `log_admin_change()` runs on update of `contact_messages`, as on
  applications. Not on delete: that would copy the sender's name into a log kept two years.
- Count for the badge: `select count(*) … where status = 'new'` with `head: true`.

Retention, added to `run_retention()`: spam after 30 days, everything after 12 months (as
today). Notes go with their message. `export_my_data()` and `erase_member()` already match
`contact_messages` by email; notes are the board's, about a message, and are deleted with it.

pgTAP (`supabase/tests/database/13_contact_inbox.test.sql`): anon can call submit but not read;
direct insert refused for anon and members; honeypot and fast submit store nothing; each rate
limit; member and admin at aal1 cannot read or call the inbox functions; admin at aal2 can take,
assign (only to an admin), finish, note, delete; spam purge after 30 days.

## 5. Frontend

- Route `meldinger` and `meldinger/:id` under `styreportal` in `src/main.tsx`, page
  `src/pages/AdminMessages.tsx`, loader `adminMessagesLoader` (runs `run_retention()` first,
  like the member list). Helpers in `src/supabase/queryHelpers/contactInbox.ts`.
- Section `src/components/sections/AdminPortalSection/MessagesSection.tsx` with `MessageList`,
  `MessagePane`, `MessageNotes`. Shared primitives from `ui/`: `Segmented`, `Input` (search
  icon), `Tag`, `Avatar`, `Dropdown`, `Dialog`, `Button`, `EmptyState`, `Alert`.
- `AdminNav` reads the new count from the portal loader, so the badge shows on every tab.
- Empty states: «Ingen nye meldinger.» (Nye), «Du har ingen meldinger.» (Mine), «Ingen treff
  på «…».» (search).
- Board UI is Norwegian only, like the rest of the Styreportal.

## 6. The email seam (later, not built now)

When the club's email service is chosen, two things connect, and nothing above changes:

1. **Notify the board of a new message.** A Supabase Database Webhook on insert into
   `contact_messages` calls an Edge Function `contact-notify`, which sends a plain-text email to
   the club inbox with a link to `/styreportal/meldinger/:id`. No message text in the email if
   the board prefers; the link is enough.
2. **Reply from the inbox.** `MessagePane` swaps the `mailto:` for a reply box. It calls an Edge
   Function `contact-reply` that checks `admin_session()` with the caller's token, sends from the
   club address with `Reply-To` the club inbox, stores the reply as a note of kind `reply`, and
   marks the message done.

Both functions call one `sendEmail({ to, replyTo, subject, text })` in
`supabase/functions/_shared/email.ts`, the only file that knows the provider (Resend, the club's
SMTP, or another). The client side already goes through one helper, `replyToMessage()` in
`contactInbox.ts`, which today returns the `mailto:` link.

## 7. Phases

1. **This PR:** both plan documents.
2. **Backend:** migration, RPC client, pgTAP tests.
3. **Public form:** `ContactUsRedesign` behind `redesignEnabled`, `ChoiceChips`, i18n.
4. **Inbox:** tab, overview panel, list, pane, notes, actions.
5. **Later, Martin's call:** turn `VITE_ENABLE_CONTACT_FORM` on; Turnstile; the email seam.
