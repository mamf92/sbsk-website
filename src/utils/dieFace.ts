// The die's pip layout and a standalone SVG of one face, shared by the `DiceLogo` button and
// the browser-tab icon (`favicon.ts`) so the two can never drift apart.

export type DieFace = 1 | 2 | 3 | 4 | 5 | 6;

const COLS = { l: 58, c: 90, r: 122 } as const;
const ROWS = { t: 52, m: 90, b: 128 } as const;
type Col = keyof typeof COLS;
type Row = keyof typeof ROWS;
const P = (col: Col, row: Row): [number, number] => [COLS[col], ROWS[row]];

/** Pip centres on the 180 x 180 die, by face. */
export const PIPS: Record<number, [number, number][]> = {
  1: [P('c', 'm')],
  2: [P('l', 't'), P('r', 'b')],
  3: [P('l', 't'), P('c', 'm'), P('r', 'b')],
  4: [P('l', 't'), P('r', 't'), P('l', 'b'), P('r', 'b')],
  5: [P('l', 't'), P('r', 't'), P('c', 'm'), P('l', 'b'), P('r', 'b')],
  6: [P('l', 't'), P('r', 't'), P('l', 'm'), P('r', 'm'), P('l', 'b'), P('r', 'b')],
};

// A browser tab icon is drawn outside the page, so it cannot read the CSS variable the
// on-page die uses. This is `--color-orange` from src/index.css, as a literal.
const ORANGE = '#f29d35';

/** One face of the die as a self-contained SVG string, orange with white pips. */
export function dieFaceSvg(face: number): string {
  const pips = (PIPS[face] ?? PIPS[6])
    .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="16" fill="#fff"/>`)
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">` +
    `<rect x="4" y="4" width="172" height="172" rx="30" fill="${ORANGE}"/>${pips}</svg>`
  );
}
