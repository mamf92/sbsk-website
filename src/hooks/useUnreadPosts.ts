import { useEffect, useState } from 'react';
import type { PostTypes } from '../sanity/queryHelpers/posts';

const STORAGE_KEY = 'sbsk-posts-seen-at';
/** The time this visit started from, so every page in one visit marks the same posts. */
const VISIT_KEY = 'sbsk-posts-seen-at-visit';
/** With nothing stored yet (a member's first visit on this device), this far back counts as new. */
const FIRST_VISIT_DAYS = 30;

function readSeenAt(now: Date): number {
  try {
    const visit = Number(sessionStorage.getItem(VISIT_KEY));
    if (visit > 0) return visit;
    const stored = Number(localStorage.getItem(STORAGE_KEY));
    if (stored > 0) return stored;
  } catch {
    // Private mode or blocked storage: fall through to the first-visit window.
  }
  return now.getTime() - FIRST_VISIT_DAYS * 86_400_000;
}

/**
 * «Ny» on the notice board and on /innlegg: a post published since the member's last visit on
 * this device. Stored per device in `localStorage`, on purpose: it is a convenience, not a
 * record, and keeping it out of the database keeps reading habits out of it too.
 *
 * The baseline is pinned for the visit (the browser tab's `sessionStorage`) before the new time
 * is written. Without that, the front page would save «now» on mount and «Alle innlegg» a click
 * later would find nothing new. So the marks stay for the whole visit, on every page that shows
 * them, and are gone on the next one.
 */
export function useUnreadPosts(enabled: boolean): (post: PostTypes) => boolean {
  const [seenAt] = useState(() => readSeenAt(new Date()));

  useEffect(() => {
    if (!enabled) return;
    try {
      if (!sessionStorage.getItem(VISIT_KEY)) sessionStorage.setItem(VISIT_KEY, String(seenAt));
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // Nothing to do: the marks just show again next time.
    }
  }, [enabled, seenAt]);

  return (post) => enabled && new Date(post.publishedAt).getTime() > seenAt;
}
