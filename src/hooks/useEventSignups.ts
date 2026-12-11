import { useMemo, useState } from 'react';
import { useRevalidator } from 'react-router-dom';
import { joinEvent, leaveEvent } from '../supabase/queryHelpers/eventParticipants';
import type { AdminEvent } from '../sanity/queryHelpers/admin-events';
import { scoreSuggestions } from '../utils/suggestions';
import { eventSignupEnabled } from '../utils/featureFlags';

export interface EventSignupsInput {
  supabaseId: string;
  events: AdminEvent[];
  joined: string[];
  counts: Record<string, number>;
  favourite: string | null;
  now: Date;
}

/**
 * Min side's sign-ups and suggestions, shared by today's overview and the new one: what the
 * member is going to, up to three events worth joining (`scoreSuggestions`), and a toggle that
 * joins or leaves in place, optimistically, rolling back if the write fails. `onError` gets
 * whether it was a leave, so the caller can word the message in its own language.
 */
export function useEventSignups({
  supabaseId,
  events,
  joined: initiallyJoined,
  counts: initialCounts,
  favourite,
  now,
}: EventSignupsInput) {
  const [joined, setJoined] = useState(() => new Set(initiallyJoined));
  const [counts, setCounts] = useState(initialCounts);
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ event: AdminEvent; leaving: boolean } | null>(null);

  const revalidator = useRevalidator();
  // Events joined at load stay in this list after a "Meld av", with "Meld meg på" again, so a
  // mistaken tap can be undone on the spot.
  const initial = useMemo(() => new Set(initiallyJoined), [initiallyJoined]);
  const mine = events.filter((event) => joined.has(event._id) || initial.has(event._id));
  // Scored once against the joined set as loaded, so a suggestion does not jump away the moment
  // the member taps it; it moves to "Mine påmeldinger" and its slot stays until the next visit.
  const suggestions = useMemo(
    () => scoreSuggestions(events, new Set(initiallyJoined), initialCounts, favourite, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, initiallyJoined, initialCounts, favourite],
  );
  const openSuggestions = suggestions.filter((event) => !joined.has(event._id));

  async function toggle(event: AdminEvent) {
    if (pending || !eventSignupEnabled) return;
    const leaving = joined.has(event._id);
    const apply = (join: boolean) => {
      setJoined((current) => {
        const next = new Set(current);
        if (join) next.add(event._id);
        else next.delete(event._id);
        return next;
      });
      setCounts((current) => ({
        ...current,
        [event._id]: Math.max(0, (current[event._id] ?? 0) + (join ? 1 : -1)),
      }));
    };
    setFailed(null);
    setPending(event._id);
    apply(!leaving);
    try {
      if (leaving) await leaveEvent(event._id, supabaseId);
      else await joinEvent(event._id, supabaseId);
      // The band's sign-up count comes from the parent route's loader.
      revalidator.revalidate();
    } catch {
      apply(leaving);
      setFailed({ event, leaving });
    } finally {
      setPending(null);
    }
  }

  return { joined, counts, pending, failed, mine, openSuggestions, toggle };
}
