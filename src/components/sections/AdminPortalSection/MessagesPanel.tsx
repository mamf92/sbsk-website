import { Link } from 'react-router-dom';
import { Alert } from '../../ui/Alert';
import { Panel } from '../../ui/Panel';
import { TextLink } from '../../ui/TextLink';
import { TOPIC_LABELS, type ContactMessage } from '../../../supabase/queryHelpers/contactInbox';
import { inboxDate } from '../../../utils/inboxDate';

/**
 * «Meldinger» on the portal overview: how many are new, and the newest open ones, so the board
 * sees them on the first page it opens (docs/plans/board-inbox.md, decision 1).
 */
export default function MessagesPanel({ messages }: { messages: ContactMessage[] | null }) {
  if (messages === null) {
    return (
      <Panel title="Meldinger">
        <Alert tone="warning">Meldingene kunne ikke hentes akkurat nå.</Alert>
      </Panel>
    );
  }
  const fresh = messages.filter((m) => m.status === 'new');
  const open = messages.filter((m) => m.status === 'new' || m.status === 'in_progress');
  return (
    <Panel title="Meldinger">
      <p className="font-body">
        {fresh.length === 0
          ? 'Ingen nye meldinger.'
          : fresh.length === 1
            ? '1 ny melding venter på noen i styret.'
            : `${fresh.length} nye meldinger venter på noen i styret.`}
      </p>
      {open.length > 0 && (
        <ul className="flex flex-col border-t border-white/30">
          {open.slice(0, 3).map((m) => (
            <li key={m.id} className="border-b border-white/30">
              <Link
                to={`/styreportal/meldinger/${m.id}`}
                className="font-body focus-visible:outline-focus-ring flex items-baseline justify-between gap-3 py-2 hover:underline focus-visible:outline-2"
              >
                <span className="min-w-0 truncate">
                  <span className={m.status === 'new' ? 'font-bold' : ''}>{m.name}</span>
                  <span className="opacity-75"> · {TOPIC_LABELS[m.topic]}</span>
                </span>
                <span className="flex-none text-xs opacity-75">{inboxDate(m.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <TextLink to="/styreportal/meldinger">Åpne innboksen</TextLink>
    </Panel>
  );
}
