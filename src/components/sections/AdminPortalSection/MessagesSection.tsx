import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useRevalidator } from 'react-router-dom';
import { Alert } from '../../ui/Alert';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Buttons';
import { Dialog } from '../../ui/Dialog';
import { Dropdown } from '../../ui/Dropdown';
import EmptyState from '../../ui/EmptyState';
import { Input } from '../../ui/Input';
import { Segmented } from '../../ui/Segmented';
import { Tag } from '../../ui/Tag';
import { Textarea } from '../../ui/Textarea';
import { buttonClasses } from '../../ui/buttonClasses';
import { linkClassesInherit } from '../../ui/Link';
import {
  TOPIC_LABELS,
  addContactNote,
  assignContactMessage,
  deleteContactMessage,
  replyToMessage,
  setContactStatus,
  takeContactMessage,
  type ContactMessage,
  type ContactNote,
  type ContactStatus,
} from '../../../supabase/queryHelpers/contactInbox';
import type { Member } from '../../../supabase/queryHelpers/getMember';
import { inboxDate, inboxDateTime } from '../../../utils/inboxDate';

export type InboxActions = {
  take: (id: string) => Promise<void>;
  assign: (id: string, memberId: string) => Promise<void>;
  setStatus: (id: string, status: ContactStatus) => Promise<void>;
  addNote: (id: string, body: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

const realActions: InboxActions = {
  take: takeContactMessage,
  assign: assignContactMessage,
  setStatus: setContactStatus,
  addNote: addContactNote,
  remove: deleteContactMessage,
};

type Filter = 'open' | 'new' | 'mine' | 'done' | 'spam';

const BASE = '/styreportal/meldinger';

const STATUS_LABEL: Record<ContactStatus, string> = {
  new: 'Ny',
  in_progress: 'Under arbeid',
  done: 'Ferdig',
  spam: 'Spam',
};

function fullName(member: Member | undefined): string {
  return member ? `${member.name} ${member.surname}`.trim() : 'Tidligere styremedlem';
}

function matchesFilter(message: ContactMessage, filter: Filter, meId: string | null): boolean {
  switch (filter) {
    case 'new':
      return message.status === 'new';
    case 'mine':
      return message.status === 'in_progress' && message.assigned_to === meId;
    case 'open':
      return message.status === 'new' || message.status === 'in_progress';
    case 'done':
      return message.status === 'done';
    case 'spam':
      return message.status === 'spam';
  }
}

function matchesQuery(message: ContactMessage, query: string): boolean {
  if (!query) return true;
  const q = query.toLocaleLowerCase('nb');
  return [message.name, message.email, message.message].some((text) =>
    text.toLocaleLowerCase('nb').includes(q),
  );
}

/**
 * «Meldinger» in the Styreportal (docs/plans/board-inbox.md): the list with search and filters
 * on the left, the open message on the right. On a phone one shows at a time, and an open
 * message has its own URL, so a link to it can be shared in the board's chat.
 *
 * Every message text is rendered as React text, never as HTML (security plan D7).
 */
export default function MessagesSection({
  messages,
  notes,
  members,
  meId,
  selectedId,
  actions = realActions,
}: {
  messages: ContactMessage[];
  notes: ContactNote[];
  members: Member[];
  /** The signed-in board member's register id. */
  meId: string | null;
  selectedId?: string;
  /** For tests; the real RPCs otherwise. */
  actions?: InboxActions;
}) {
  const [filter, setFilter] = useState<Filter>('open');
  const [query, setQuery] = useState('');
  const membersById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const count = (f: Filter) => messages.filter((m) => matchesFilter(m, f, meId)).length;
  // A search looks everywhere but spam, so an old conversation is found without switching tab.
  const searching = query.trim().length > 0;
  const shown = messages.filter((m) =>
    searching
      ? filter === 'spam'
        ? m.status === 'spam' && matchesQuery(m, query.trim())
        : m.status !== 'spam' && matchesQuery(m, query.trim())
      : matchesFilter(m, filter, meId),
  );
  const selected = messages.find((m) => m.id === selectedId) ?? null;
  const spamCount = count('spam');

  const options = [
    { value: 'open' as const, label: `Åpne (${count('open')})` },
    { value: 'new' as const, label: `Nye (${count('new')})` },
    { value: 'mine' as const, label: `Mine (${count('mine')})` },
    { value: 'done' as const, label: `Ferdige (${count('done')})` },
  ];

  return (
    <div className="text-darkestblue grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] dark:text-white">
      <section
        aria-label="Alle meldinger"
        className={`flex flex-col gap-4 ${selected ? 'max-lg:hidden' : ''}`}
      >
        <Input
          icon="search"
          type="search"
          aria-label="Søk i meldinger"
          placeholder="Søk i navn, e-post og tekst"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="overflow-x-auto">
          <Segmented
            label="Vis meldinger"
            size="sm"
            options={options}
            value={filter === 'spam' ? 'open' : filter}
            onChange={setFilter}
          />
        </div>
        {filter === 'spam' && (
          <p className="font-body flex items-center justify-between text-sm">
            <span className="font-bold">Spam ({spamCount})</span>
            <button
              type="button"
              className={`${linkClassesInherit} cursor-pointer underline`}
              onClick={() => setFilter('open')}
            >
              Tilbake til åpne
            </button>
          </p>
        )}

        {shown.length === 0 ? (
          <EmptyState
            variant="inline"
            headingLevel={3}
            title={
              searching
                ? `Ingen treff på «${query.trim()}».`
                : filter === 'mine'
                  ? 'Du har ingen meldinger.'
                  : filter === 'done'
                    ? 'Ingen ferdige meldinger ennå.'
                    : filter === 'spam'
                      ? 'Ingen spam.'
                      : 'Ingen nye meldinger.'
            }
          />
        ) : (
          <ul className="dark:bg-darkblue flex flex-col border border-gray-300 bg-white dark:border-white/20">
            {shown.map((message) => (
              <MessageRow
                key={message.id}
                message={message}
                assignee={message.assigned_to ? membersById.get(message.assigned_to) : undefined}
                current={message.id === selectedId}
              />
            ))}
          </ul>
        )}

        {filter !== 'spam' && spamCount > 0 && (
          <button
            type="button"
            className={`${linkClassesInherit} font-body w-fit cursor-pointer text-sm underline`}
            onClick={() => setFilter('spam')}
          >
            Vis spam ({spamCount})
          </button>
        )}
      </section>

      <section aria-label="Valgt melding" className={selected ? '' : 'max-lg:hidden'}>
        {selected ? (
          <MessagePane
            key={selected.id}
            message={selected}
            notes={notes.filter((n) => n.message_id === selected.id)}
            members={members}
            membersById={membersById}
            meId={meId}
            actions={actions}
          />
        ) : selectedId ? (
          <Alert tone="warning">
            Fant ikke meldingen. Den kan være slettet.{' '}
            <Link to={BASE} className={`${linkClassesInherit} underline`}>
              Til alle meldinger
            </Link>
          </Alert>
        ) : (
          <div className="font-body flex h-full min-h-48 items-center justify-center border border-dashed border-gray-300 p-8 text-center text-gray-500 dark:border-white/20 dark:text-white/70">
            Velg en melding i listen.
          </div>
        )}
      </section>
    </div>
  );
}

function MessageRow({
  message,
  assignee,
  current,
}: {
  message: ContactMessage;
  assignee: Member | undefined;
  current: boolean;
}) {
  const isNew = message.status === 'new';
  const firstLine = message.message.split('\n').find((line) => line.trim()) ?? '';
  return (
    <li className="border-b border-gray-300 last:border-b-0 dark:border-white/20">
      <Link
        to={`${BASE}/${message.id}`}
        aria-current={current ? 'true' : undefined}
        className={`focus-visible:outline-focus-ring flex gap-3 px-4 py-3 hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:hover:bg-white/10 ${current ? 'bg-cream text-darkestblue dark:bg-cream dark:text-darkestblue border-orange border-l-4' : ''}`}
      >
        <span
          aria-hidden="true"
          className={`mt-2 size-2 flex-none ${isNew ? 'bg-orange' : 'bg-transparent'}`}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className={`font-body truncate ${isNew ? 'font-bold' : ''}`}>
              {isNew && <span className="sr-only">Ny: </span>}
              {message.name}
            </span>
            <span className="font-body flex-none text-xs opacity-75">
              {inboxDate(message.created_at)}
            </span>
          </span>
          <span className="flex items-center gap-2">
            <Tag tone={message.topic === 'other' ? 'blue' : 'orange'}>
              {TOPIC_LABELS[message.topic]}
            </Tag>
            {message.locale === 'en' && <Tag>EN</Tag>}
            <span className="font-body min-w-0 flex-1 truncate text-sm opacity-80">
              {firstLine}
            </span>
            {assignee && (
              <Avatar
                size="xs"
                name={`${assignee.name} ${assignee.surname}`}
                title={`${assignee.name} har denne`}
              />
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}

function errorText(error: unknown): string {
  return typeof error === 'object' && error !== null && 'message' in error
    ? String((error as { message: unknown }).message)
    : '';
}

/**
 * «Svar på e-post» asks how before it acts: a `mailto:` opens whichever mail program the
 * computer has set up, which is often not the one a board member writes from. So the first
 * press offers «Åpne e-postklient» or «Kopier e-postadresse» to paste into webmail.
 */
function ReplyChoice({
  email,
  href,
  primary,
  onReply,
}: {
  email: string;
  href: string;
  primary: boolean;
  onReply: () => void;
}) {
  const [choosing, setChoosing] = useState(false);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const openRef = useRef<HTMLAnchorElement>(null);

  // The pressed button is gone, so focus moves to the first of the two choices.
  useEffect(() => {
    if (choosing) openRef.current?.focus();
  }, [choosing]);

  if (!choosing) {
    return (
      <Button size="sm" variant={primary ? 'primary' : 'outline'} onClick={() => setChoosing(true)}>
        Svar på e-post
      </Button>
    );
  }

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopy('copied');
      onReply();
    } catch {
      setCopy('failed');
    }
  };

  return (
    <div role="group" aria-label="Svar på e-post" className="flex flex-wrap items-center gap-2">
      <a
        ref={openRef}
        href={href}
        onClick={onReply}
        className={buttonClasses({ variant: primary ? 'primary' : 'outline', size: 'sm' })}
      >
        Åpne e-postklient
      </a>
      <span className="font-body text-sm">eller</span>
      <Button size="sm" variant="outline" onClick={() => void onCopy()}>
        {copy === 'copied' ? 'Kopiert' : 'Kopier e-postadresse'}
      </Button>
      <span role="status" className="font-body text-sm">
        {copy === 'failed' ? `Kunne ikke kopiere. Adressen er ${email}.` : ''}
      </span>
    </div>
  );
}

function MessagePane({
  message,
  notes,
  members,
  membersById,
  meId,
  actions,
}: {
  message: ContactMessage;
  notes: ContactNote[];
  members: Member[];
  membersById: Map<string, Member>;
  meId: string | null;
  actions: InboxActions;
}) {
  const revalidator = useRevalidator();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [askedDone, setAskedDone] = useState(false);
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const run = async (action: () => Promise<void>, after?: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      after?.();
      revalidator.revalidate();
    } catch (err) {
      setError(
        errorText(err).includes('not_board_member')
          ? 'Bare aktive styremedlemmer kan få en melding.'
          : 'Kunne ikke lagre. Prøv igjen.',
      );
    } finally {
      setBusy(false);
    }
  };

  if (deleted) {
    return (
      <Alert tone="success">
        Meldingen er slettet.{' '}
        <Link to={BASE} className={`${linkClassesInherit} underline`}>
          Til alle meldinger
        </Link>
      </Alert>
    );
  }

  const assignee = message.assigned_to ? membersById.get(message.assigned_to) : undefined;
  const mine = message.assigned_to !== null && message.assigned_to === meId;
  const board = members.filter((m) => m.is_admin && m.status === 'active');
  const reply = replyToMessage(message);
  const open = message.status === 'new' || message.status === 'in_progress';

  const history = [
    `Mottatt ${inboxDateTime(message.created_at)}`,
    message.assigned_at && assignee
      ? `${assignee.name} tok den ${inboxDateTime(message.assigned_at)}`
      : null,
    message.done_at && message.status === 'done'
      ? `Ferdig ${inboxDateTime(message.done_at)}${message.done_by ? ` (${membersById.get(message.done_by)?.name ?? 'styret'})` : ''}`
      : null,
  ].filter(Boolean);

  return (
    <article className="dark:bg-darkblue flex flex-col gap-5 border border-gray-300 bg-white p-5 sm:p-6 dark:border-white/20">
      <Link
        to={BASE}
        className={`${linkClassesInherit} font-body w-fit text-sm underline lg:hidden`}
      >
        ← Alle meldinger
      </Link>

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={message.topic === 'other' ? 'blue' : 'orange'}>
            {TOPIC_LABELS[message.topic]}
          </Tag>
          {message.locale === 'en' && <Tag>Engelsk</Tag>}
          <span className="font-body text-sm opacity-75">{STATUS_LABEL[message.status]}</span>
        </div>
        <h2 className="font-heading text-h2 font-bold break-words">{message.name}</h2>
        <a
          href={`mailto:${message.email}`}
          className={`${linkClassesInherit} font-body w-fit underline`}
        >
          {message.email}
        </a>
        <p className="font-body text-xs opacity-75">{history.join(' · ')}</p>
      </header>

      <div className="bg-cream text-darkestblue font-body border-orange border-l-4 p-4 break-words whitespace-pre-line">
        {message.message}
      </div>

      {/* Who has it, and the one next step. */}
      <div className="flex flex-col gap-3 border-y border-gray-300 py-4 dark:border-white/20">
        {message.status === 'new' && (
          <p className="font-body text-sm">Ingen i styret har tatt denne ennå.</p>
        )}
        {message.status === 'in_progress' && (
          <p className="font-body flex items-center gap-2 text-sm">
            {assignee && <Avatar size="xs" name={fullName(assignee)} />}
            {mine ? 'Du har denne.' : `${fullName(assignee)} har denne.`}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {message.status === 'new' && (
            <Button
              size="sm"
              variant="primary"
              disabled={busy}
              onClick={() => run(() => actions.take(message.id))}
            >
              Jeg tar den
            </Button>
          )}
          {message.status !== 'spam' && (
            <ReplyChoice
              email={message.email}
              href={reply.href}
              primary={message.status !== 'new'}
              onReply={() => setAskedDone(open)}
            />
          )}
          {open && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => run(() => actions.setStatus(message.id, 'done'))}
            >
              Merk som ferdig
            </Button>
          )}
          {message.status === 'done' && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => run(() => actions.setStatus(message.id, 'in_progress'))}
            >
              Gjenåpne
            </Button>
          )}
          {open && board.length > 1 && (
            <Dropdown
              label="Gi til"
              options={[
                { value: '', label: 'Gi til …' },
                ...board
                  .filter((m) => m.id !== message.assigned_to)
                  .map((m) => ({ value: m.id, label: fullName(m) })),
              ]}
              value=""
              onChange={(memberId) => {
                if (memberId) void run(() => actions.assign(message.id, memberId));
              }}
            />
          )}
        </div>
        {askedDone && open && (
          <Alert tone="info">
            Sendte du svaret?{' '}
            <Button
              size="xs"
              variant="primary"
              disabled={busy}
              onClick={() =>
                run(
                  () => actions.setStatus(message.id, 'done'),
                  () => setAskedDone(false),
                )
              }
            >
              Ja, merk som ferdig
            </Button>
          </Alert>
        )}
        {error && <Alert>{error}</Alert>}
      </div>

      <section aria-labelledby="notes-heading" className="flex flex-col gap-3">
        <h3 id="notes-heading" className="font-heading text-h3 font-bold">
          Notater til styret
        </h3>
        {notes.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {notes.map((n) => (
              <li
                key={n.id}
                className="font-body border-l-2 border-gray-300 pl-3 dark:border-white/30"
              >
                <p className="break-words whitespace-pre-line">{n.body}</p>
                <p className="text-xs opacity-75">
                  {n.author_id ? fullName(membersById.get(n.author_id)) : 'Tidligere styremedlem'} ·{' '}
                  {inboxDateTime(n.created_at)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body text-sm opacity-75">
            Ingen notater. Avsenderen ser aldri notatene.
          </p>
        )}
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const body = note.trim();
            if (!body) return;
            void run(
              () => actions.addNote(message.id, body),
              () => setNote(''),
            );
          }}
        >
          <label htmlFor="inbox-note" className="sr-only">
            Nytt notat
          </label>
          <Textarea
            id="inbox-note"
            rows={2}
            maxLength={1000}
            placeholder="For eksempel: Ringte henne, ordnet."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={busy}
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            className="w-fit"
            disabled={busy || !note.trim()}
          >
            Lagre notat
          </Button>
        </form>
      </section>

      {/* Kept apart from the next step, so they are never hit by mistake. */}
      <footer className="font-body flex flex-wrap gap-4 border-t border-gray-300 pt-4 text-sm dark:border-white/20">
        <button
          type="button"
          className={`${linkClassesInherit} cursor-pointer underline`}
          disabled={busy}
          onClick={() =>
            run(() => actions.setStatus(message.id, message.status === 'spam' ? 'new' : 'spam'))
          }
        >
          {message.status === 'spam' ? 'Ikke spam' : 'Marker som spam'}
        </button>
        <button
          type="button"
          className={`${linkClassesInherit} cursor-pointer underline`}
          disabled={busy}
          onClick={() => setConfirmDelete(true)}
        >
          Slett meldingen
        </button>
      </footer>

      {confirmDelete && (
        <Dialog title="Slette meldingen?" onClose={() => setConfirmDelete(false)}>
          <p className="font-body">
            Meldingen fra {message.name} og notatene slettes for godt. Bruk dette når noen ber om å
            bli slettet. Gamle meldinger slettes av seg selv etter 12 måneder.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="danger"
              size="sm"
              disabled={busy}
              onClick={() =>
                run(
                  () => actions.remove(message.id),
                  () => {
                    setConfirmDelete(false);
                    setDeleted(true);
                  },
                )
              }
            >
              Slett
            </Button>
            <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)}>
              Avbryt
            </Button>
          </div>
        </Dialog>
      )}
    </article>
  );
}
