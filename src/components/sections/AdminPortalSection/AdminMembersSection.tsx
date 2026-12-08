import { useMemo, useState } from 'react';
import { useRevalidator, useSearchParams } from 'react-router-dom';
import { ActionMenu, type ActionMenuItem } from '../../ui/ActionMenu';
import { Alert } from '../../ui/Alert';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Buttons';
import { buttonClasses } from '../../ui/buttonClasses';
import { Chip } from '../../ui/Chip';
import EmptyState from '../../ui/EmptyState';
import { Input } from '../../ui/Input';
import { Segmented } from '../../ui/Segmented';
import { Tag } from '../../ui/Tag';
import MemberForm from '../BoardPortalSection/MemberForm';
import ManualBadgesDialog from './ManualBadgesDialog';
import MarkPaidDialog from './MarkPaidDialog';
import MemberStatusDialog from './MemberStatusDialog';
import { createMember } from '../../../supabase/queryHelpers/createMember';
import { editMember } from '../../../supabase/queryHelpers/editMember';
import { markMembershipPaid } from '../../../supabase/queryHelpers/markMembershipPaid';
import { setMemberStatus } from '../../../supabase/queryHelpers/setMemberStatus';
import type { Member } from '../../../supabase/queryHelpers/getMember';
import type { SeasonStatus } from '../../../supabase/queryHelpers/getSeasonStatus';
import {
  compareMemberNames,
  currentSeason,
  filterMembers,
  memberMatches,
  membersCsv,
  paymentReminderMailto,
  type MemberFilter,
} from '../../../utils/membership';

/** Shown instead of payment status when the `member_season_status` read fails. */
export const PAYMENTS_UNAVAILABLE =
  'Betalingsstatus kunne ikke hentes akkurat nå. Medlemslisten vises uten den. Prøv å laste siden på nytt.';

const NO_STATUS: Record<string, SeasonStatus> = {};

type AdminMembersSectionProps = {
  members: Member[];
  /** `null` when the payment view could not be read: payments are then hidden, not guessed. */
  seasonStatus: Record<string, SeasonStatus> | null;
  /**
   * `paper`: the new design (docs/plans/redesign-board-portal.md, decision 6). One button size
   * per row (`sm`, like the toolbar), and only the payment tick in orange.
   */
  look?: 'panel' | 'paper';
};

// The filter lives in the URL (`?status=deaktivert&betalt=nei&styret=ja`) so the overview's
// numbers can link straight into a filtered list, and a filtered list can be shared on the board.
const statusParam: Record<string, MemberFilter> = { deaktivert: 'disabled', alle: 'all' };
const statusValue: Record<MemberFilter, string | null> = {
  active: null,
  disabled: 'deaktivert',
  all: 'alle',
};

const filterOptions = [
  { value: 'active', label: 'Aktive' },
  { value: 'disabled', label: 'Deaktiverte' },
  { value: 'all', label: 'Alle' },
] as const;

type OpenDialog =
  | { kind: 'edit'; member?: Member }
  | { kind: 'paid'; member: Member }
  | { kind: 'status'; member: Member }
  | { kind: 'badges'; member: Member }
  | null;

function downloadCsv(csv: string, filename: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * `/styreportal/medlemmer`: the register. Filter by status and payment, search, and act on a
 * member in place: edit, tick as paid, deactivate. The CSV and the reminder use the current
 * filter, so "Ikke betalt" plus "Send påminnelse" is the treasurer's whole routine.
 */
export default function AdminMembersSection({
  members,
  seasonStatus: seasonStatusOrNull,
  look = 'panel',
}: AdminMembersSectionProps) {
  const paper = look === 'paper';
  const season = currentSeason();
  const paymentsKnown = seasonStatusOrNull !== null;
  const seasonStatus = seasonStatusOrNull ?? NO_STATUS;
  const revalidator = useRevalidator();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<OpenDialog>(null);

  const filter = statusParam[params.get('status') ?? ''] ?? 'active';
  const unpaidOnly = paymentsKnown && params.get('betalt') === 'nei';
  const boardOnly = params.get('styret') === 'ja';

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const visible = useMemo(
    () =>
      filterMembers(members, seasonStatus, filter, { unpaidOnly, boardOnly })
        .filter((m) => memberMatches(m, query))
        .sort(compareMemberNames),
    [members, seasonStatus, filter, unpaidOnly, boardOnly, query],
  );

  const unpaidEmails = (paymentsKnown ? visible : [])
    .filter((m) => m.status === 'active' && !seasonStatus[m.id]?.paid)
    .map((m) => m.email);

  const done = () => revalidator.revalidate();

  return (
    <section aria-labelledby="members-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h2
            id="members-heading"
            className="font-heading text-h2 text-darkblue font-bold dark:text-white"
          >
            Medlemsliste
          </h2>
          <p className="font-body text-darkestblue dark:text-white">
            {visible.length} av {members.length} medlemmer vises.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            icon="add"
            onClick={() => setDialog({ kind: 'edit' })}
          >
            Legg til medlem
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-darkblue dark:text-white"
            disabled={visible.length === 0 || !paymentsKnown}
            onClick={() =>
              downloadCsv(membersCsv(visible, seasonStatus, season), `medlemmer-${season}.csv`)
            }
          >
            Last ned CSV
          </Button>
          {unpaidEmails.length > 0 && (
            <a
              href={paymentReminderMailto(unpaidEmails, season)}
              className={buttonClasses({
                variant: 'outline',
                size: 'sm',
                className: 'text-darkblue dark:text-white',
              })}
            >
              Send betalingspåminnelse ({unpaidEmails.length})
            </a>
          )}
        </div>
      </div>

      {!paymentsKnown && <Alert tone="warning">{PAYMENTS_UNAVAILABLE}</Alert>}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Vis medlemmer"
            options={filterOptions}
            value={filter}
            onChange={(value) => setParam('status', statusValue[value])}
          />
          {paymentsKnown && (
            <Chip
              className="normal-case"
              active={unpaidOnly}
              onClick={() => setParam('betalt', unpaidOnly ? null : 'nei')}
            >
              Ikke betalt {season}
            </Chip>
          )}
          <Chip active={boardOnly} onClick={() => setParam('styret', boardOnly ? null : 'ja')}>
            Styret
          </Chip>
        </div>
        <div className="md:w-80">
          <Input
            type="search"
            icon="search"
            aria-label="Søk etter medlem"
            placeholder="Søk etter navn, e-post eller telefon"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          variant="inline"
          headingLevel={3}
          title={members.length === 0 ? 'Ingen medlemmer' : 'Ingen treff'}
          body={
            members.length === 0
              ? 'Det finnes ingen medlemmer i registeret ennå.'
              : 'Ingen medlemmer passer filteret eller søket.'
          }
        />
      ) : (
        <ul
          aria-label="Medlemmer"
          className="flex flex-col border-t border-gray-300 dark:border-white/20"
        >
          {visible.map((member) =>
            paper ? (
              <PaperRow
                key={member.id}
                member={member}
                season={season}
                paymentsKnown={paymentsKnown}
                paid={seasonStatus[member.id]?.paid ?? false}
                open={(kind) => setDialog({ kind, member })}
              />
            ) : (
              <PanelRow
                key={member.id}
                member={member}
                season={season}
                paymentsKnown={paymentsKnown}
                paid={seasonStatus[member.id]?.paid ?? false}
                open={(kind) => setDialog({ kind, member })}
              />
            ),
          )}
        </ul>
      )}

      {dialog?.kind === 'edit' && (
        <MemberForm
          member={dialog.member}
          onSubmitMember={async (values) => {
            const fields = {
              name: values.name,
              surname: values.surname,
              phone: values.phone,
              email: values.email,
              is_admin: values.is_admin,
            };
            if (values.id) await editMember({ id: values.id, ...fields });
            else await createMember(fields);
            done();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'paid' && (
        <MarkPaidDialog
          member={dialog.member}
          season={season}
          onSubmit={async (payment) => {
            await markMembershipPaid(payment);
            done();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'badges' && (
        <ManualBadgesDialog member={dialog.member} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === 'status' && (
        <MemberStatusDialog
          member={dialog.member}
          onSubmit={async (status, reason) => {
            await setMemberStatus(dialog.member.id, status, reason);
            done();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}

type RowProps = {
  member: Member;
  season: number;
  paymentsKnown: boolean;
  paid: boolean;
  open: (kind: 'edit' | 'paid' | 'status' | 'badges') => void;
};

/** Today's row: navy buttons for every action. */
function PanelRow({ member, season, paymentsKnown, paid, open }: RowProps) {
  const active = member.status === 'active';
  const fullName = `${member.name} ${member.surname}`.trim();
  return (
    <li
      aria-label={fullName}
      className="text-darkestblue flex flex-col gap-3 border-b border-gray-300 py-4 md:flex-row md:items-center md:justify-between dark:border-white/20 dark:text-white"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-heading font-bold break-words capitalize">{fullName}</p>
        <p className="font-body text-sm break-all">
          {member.email}
          {member.phone && <span className="whitespace-nowrap"> · {member.phone}</span>}
        </p>
        <div className="flex flex-wrap gap-1 pt-1">
          {active ? (
            paymentsKnown && (
              <Tag tone={paid ? 'blue' : 'orange'}>{paid ? `Betalt ${season}` : 'Ikke betalt'}</Tag>
            )
          ) : (
            <Tag tone="orange">Deaktivert</Tag>
          )}
          {member.is_admin && <Tag>Styret</Tag>}
          {!member.supabase_id && <Tag tone="orange">Ingen konto</Tag>}
        </div>
        {!active && member.disabled_reason && (
          <p className="font-body text-sm">Årsak: {member.disabled_reason}</p>
        )}
      </div>
      <div className="flex flex-none flex-wrap gap-2">
        <Button
          variant="tertiary"
          size="xs"
          aria-label={`Rediger ${fullName}`}
          onClick={() => open('edit')}
        >
          Rediger
        </Button>
        {active && paymentsKnown && !paid && (
          <Button
            variant="primary"
            size="xs"
            aria-label={`Marker ${fullName} som betalt`}
            onClick={() => open('paid')}
          >
            Marker som betalt
          </Button>
        )}
        {active && (
          <Button
            variant="tertiary"
            size="xs"
            aria-label={`Merker for ${fullName}`}
            onClick={() => open('badges')}
          >
            Merker
          </Button>
        )}
        <Button
          variant="outline"
          size="xs"
          aria-label={`${active ? 'Deaktiver' : 'Aktiver'} ${fullName}`}
          onClick={() => open('status')}
        >
          {active ? 'Deaktiver' : 'Aktiver'}
        </Button>
      </div>
    </li>
  );
}

/**
 * The new design's row (docs/plans/redesign-board-portal.md, polish pass): a face, the name and
 * how to reach them, one quiet line for payment, and at most one button beside «Mer». Unpaid is
 * the normal state early in a season, so it is plain text, not an orange tag on every row.
 */
function PaperRow({ member, season, paymentsKnown, paid, open }: RowProps) {
  const active = member.status === 'active';
  const fullName = `${member.name} ${member.surname}`.trim();
  const menu: ActionMenuItem[] = [
    { key: 'edit', label: 'Rediger', onSelect: () => open('edit') },
    ...(active ? [{ key: 'badges', label: 'Merker', onSelect: () => open('badges') }] : []),
    {
      key: 'status',
      label: active ? 'Deaktiver' : 'Aktiver',
      onSelect: () => open('status'),
      danger: active,
    },
  ];
  return (
    <li
      aria-label={fullName}
      className="text-darkestblue grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 border-b border-black/15 py-3 md:grid-cols-[auto_minmax(0,1fr)_8rem_12rem] md:gap-x-5 dark:border-white/15 dark:text-white"
    >
      <Avatar name={fullName} size="md" className={active ? '' : 'opacity-60'} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="font-heading flex flex-wrap items-center gap-x-2 gap-y-1 font-bold break-words capitalize">
          <span className={active ? '' : 'line-through decoration-1'}>{fullName}</span>
          {member.is_admin && <Tag tone="quiet">Styret</Tag>}
          {!active && <Tag tone="quiet">Deaktivert</Tag>}
          {!member.supabase_id && <Tag tone="quiet">Ingen konto</Tag>}
        </p>
        <p className="font-body text-darkestblue/75 text-sm break-all dark:text-white/75">
          {member.email}
          {member.phone && <span className="whitespace-nowrap"> · {member.phone}</span>}
        </p>
        {!active && member.disabled_reason && (
          <p className="font-body text-sm">Årsak: {member.disabled_reason}</p>
        )}
      </div>
      <p className="font-body col-start-2 text-sm md:col-start-auto">
        {active && paymentsKnown ? (
          paid ? (
            <span className="text-success font-bold dark:text-white">
              <span aria-hidden="true">✓ </span>Betalt {season}
            </span>
          ) : (
            <span className="text-darkestblue/75 dark:text-white/75">Ikke betalt</span>
          )
        ) : null}
      </p>
      <div className="col-start-2 flex flex-wrap gap-2 md:col-start-auto md:justify-end">
        {active && paymentsKnown && !paid && (
          <Button
            variant="outline"
            size="sm"
            aria-label={`Marker ${fullName} som betalt`}
            onClick={() => open('paid')}
          >
            Marker betalt
          </Button>
        )}
        <ActionMenu label="Mer" name={`Flere valg for ${fullName}`} items={menu} />
      </div>
    </li>
  );
}
