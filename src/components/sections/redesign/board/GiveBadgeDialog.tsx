import { useEffect, useMemo, useState } from 'react';
import { Alert } from '../../../ui/Alert';
import { BadgeMedal } from '../../../ui/BadgeMedal';
import { Button } from '../../../ui/Buttons';
import { Checkbox } from '../../../ui/Checkbox';
import { Dialog } from '../../../ui/Dialog';
import { Input } from '../../../ui/Input';
import { LoadingIndicator } from '../../../ui/LoadingIndicator';
import { badgeArt } from '../../../../content/badgeArt';
import { BADGES } from '../../../../content/badges';
import { getBadgeHolders, setManualBadges } from '../../../../supabase/queryHelpers/badges';
import type { Member } from '../../../../supabase/queryHelpers/getMember';
import { compareMemberNames, memberMatches } from '../../../../utils/membership';

type GiveBadgeDialogProps = {
  slug: string;
  members: Member[];
  onClose: () => void;
  /** For tests; the real helpers otherwise. */
  loadHolders?: (slug: string) => Promise<string[]>;
  give?: (memberId: string, give: string[], takeBack: string[]) => Promise<void>;
};

const fullName = (m: Member) => `${m.name} ${m.surname}`.trim();

/**
 * «Gi et merke» (docs/plans/redesign-board-portal.md, decision 4): one board-given badge to
 * several members at once, after the game night where they earned it. Members who already
 * hold it are ticked and locked; taking a badge back stays in the member's own dialog. Each
 * member is one `set_manual_badges` call, which ignores a badge already held, so a retry after
 * a partial failure is safe.
 */
export function GiveBadgeDialog({
  slug,
  members,
  onClose,
  loadHolders = getBadgeHolders,
  give = setManualBadges,
}: GiveBadgeDialogProps) {
  const badge = BADGES[slug];
  const name = badge?.name.nb ?? slug;
  const [holders, setHolders] = useState<Set<string> | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => {
    let current = true;
    loadHolders(slug)
      .then((ids) => current && setHolders(new Set(ids)))
      .catch(() => current && setLoadError(true));
    return () => {
      current = false;
    };
  }, [loadHolders, slug]);

  const active = useMemo(
    () => members.filter((m) => m.status === 'active').sort(compareMemberNames),
    [members],
  );
  const shown = active.filter((m) => memberMatches(m, query));

  const toggle = (id: string, on: boolean) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (chosen.size === 0) return;
    setSaving(true);
    setFailed([]);
    const ids = [...chosen];
    const results = await Promise.allSettled(ids.map((id) => give(id, [slug], [])));
    setSaving(false);
    const notSaved = ids.filter((_, i) => results[i].status === 'rejected');
    if (notSaved.length === 0) {
      onClose();
      return;
    }
    // Keep only the ones that failed ticked, and move the saved ones to "har merket".
    setHolders((prev) => new Set([...(prev ?? []), ...ids.filter((id) => !notSaved.includes(id))]));
    setChosen(new Set(notSaved));
    setFailed(notSaved.map((id) => fullName(active.find((m) => m.id === id)!)));
  };

  return (
    <Dialog title={`Gi «${name}»`} onClose={onClose}>
      <form className="flex flex-col gap-4 text-white" onSubmit={handleSubmit}>
        <div className="flex items-center gap-4">
          <BadgeMedal art={badgeArt(slug)} name={name} earned size="sm" />
          <p className="font-body">{badge?.description.nb}</p>
        </div>
        {loadError ? (
          <Alert>Kunne ikke hente hvem som har merket. Lukk og prøv igjen.</Alert>
        ) : holders === null ? (
          <LoadingIndicator />
        ) : (
          <>
            <Input
              type="search"
              icon="search"
              aria-label="Søk etter medlem"
              placeholder="Søk etter navn"
              value={query}
              disabled={saving}
              onChange={(e) => setQuery(e.target.value)}
            />
            <fieldset className="flex max-h-[40vh] flex-col overflow-y-auto border-y border-white/25">
              <legend className="sr-only">Medlemmer som får merket</legend>
              {shown.length === 0 && <p className="font-body py-3">Ingen treff.</p>}
              {shown.map((member) => {
                const has = holders.has(member.id);
                return (
                  <label
                    key={member.id}
                    className="font-body flex min-h-11 items-center gap-3 border-b border-white/15 py-2 last:border-b-0"
                  >
                    <Checkbox
                      checked={has || chosen.has(member.id)}
                      // Locked while saving: the save sends the ticks it started with.
                      disabled={has || saving}
                      onChange={(e) => toggle(member.id, e.target.checked)}
                    />
                    <span className="capitalize">{fullName(member)}</span>
                    {has && <span className="ml-auto text-sm text-white/75">Har merket</span>}
                  </label>
                );
              })}
            </fieldset>
          </>
        )}
        {failed.length > 0 && (
          <Alert>Kunne ikke gi merket til {failed.join(', ')}. Prøv igjen.</Alert>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            Avbryt
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={saving}
            disabled={holders === null || chosen.size === 0}
          >
            {chosen.size > 0 ? `Gi merket til ${chosen.size}` : 'Gi merket'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
