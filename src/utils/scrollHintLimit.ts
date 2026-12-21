const KEY = 'sbsk:scroll-hint-plays';
const MAX_PLAYS = 2;

let countedThisLoad = false;

function readPlays(): number {
  try {
    const n = Number(window.localStorage.getItem(KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** True while the swipe hint has played fewer than twice. Read only; safe to call on render. */
export function shouldPlayScrollHint(): boolean {
  return readPlays() < MAX_PLAYS;
}

/** Counts this page load as one play, once. Call from an effect after the hint was shown. */
export function recordScrollHintPlay(): void {
  if (countedThisLoad) return;
  countedThisLoad = true;
  try {
    window.localStorage.setItem(KEY, String(readPlays() + 1));
  } catch {
    // Storage blocked (private mode): the hint just plays every time.
  }
}
