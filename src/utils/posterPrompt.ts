/**
 * The club's house prompt for AI-made posters. The board pastes the result into their own AI
 * tool and gets ONE finished poster back (an image or a PDF, as chosen), with the event text on it; nothing here calls
 * an API. The rules behind every line are in `docs/IMAGE_DESIGN_LANGUAGE.md`: change both together.
 */

/** The short text fields: title, the one sentence, date, time and place. */
export const POSTER_FIELD_MAX_LENGTH = 100;
/** The «Motiv og stemning» free text. */
export const POSTER_WISHES_MAX_LENGTH = 400;

/**
 * Image models spell a few large words well and garble long lines. Past this many words or
 * characters the form shows a gentle tip, it does not block anything.
 */
const LONG_LINE_WORDS = 6;
const LONG_LINE_CHARS = 40;

export type PosterFormat = 'portrait' | 'landscape';
export type PosterFileType = 'image' | 'pdf';

export interface PosterDetails {
  title?: string;
  /** One short sentence under the title. */
  tagline?: string;
  date?: string;
  time?: string;
  place?: string;
  /** Free text: the motif and mood the board wants. Guides the picture, never printed. */
  wishes?: string;
  format?: PosterFormat;
  /** What the tool hands back: one PNG (default) or one single-page PDF. */
  file?: PosterFileType;
}

const STYLE =
  'Flat vector-style illustration with a soft paper-like texture, calm and uncluttered. ' +
  'Palette strictly limited to deep navy #002F5F (background, about 60%), darkest navy #031F3B (shadows), ' +
  'warm orange #F29D35 (accent), dark orange #CB7925 (secondary accent) and cream #FAF3E4 (highlights). No other colours. ' +
  'Soft light from the upper left, gentle shadows, no glow, no gradients beyond subtle shading. ' +
  'Straight-on or slightly elevated view, ONE clear focal object, two or three simple supporting shapes that overlap it. ' +
  'Wooden board game pieces (meeples, hexagonal tiles, cards) in simple chunky shapes. ' +
  'No logos, no people, no faces, no watermark. ' +
  'Avoid: dice, boxes of games, horizon lines or landscapes, rows of identical meeples, more than five objects, tiny details.';

const LAYOUT: Record<PosterFormat, string> = {
  portrait: 'text in the top and bottom thirds with the illustration between.',
  landscape: 'text on the left or right with the illustration beside it.',
};

const SIZE: Record<PosterFileType, Record<PosterFormat, string>> = {
  image: {
    portrait: 'Portrait poster, 2:3, exactly 1024 x 1536 pixels,',
    landscape: 'Landscape poster, 3:2, exactly 1536 x 1024 pixels,',
  },
  pdf: {
    portrait: 'Portrait A4 poster, 210 x 297 mm,',
    landscape: 'Landscape A4 poster, 297 x 210 mm,',
  },
};

/**
 * What the tool must hand back: exactly the file type the board chose, once. Without this,
 * agent-style tools read «ready to print» as a print job and return a vector PDF with bleed
 * plus a text-free proof PNG (Martin, 18 Dec 2026).
 */
const OUTPUT: Record<PosterFileType, string> = {
  image:
    'Output: exactly ONE raster image (PNG) and nothing else, with the text drawn inside that image. ' +
    'Do not make a PDF, SVG, vector or print file, and do not return a separate proof or artwork-only version.',
  pdf:
    'Output: exactly ONE single-page PDF and nothing else. The page shows the whole finished poster, ' +
    'illustration and text together. Do not return a separate PNG, proof or artwork-only version.',
};

/** The same rule for a poster picture with no text, which must not mention drawn text. */
const OUTPUT_NO_TEXT: Record<PosterFileType, string> = {
  image:
    'Output: exactly ONE raster image (PNG) and nothing else. ' +
    'Do not make a PDF, SVG, vector or print file, and do not return a separate proof.',
  pdf: 'Output: exactly ONE single-page PDF with the picture and nothing else. Do not return a separate PNG or proof.',
};

const LAYOUT_NO_TEXT: Record<PosterFormat, string> = {
  portrait: 'the illustration in the middle, plain navy space above and below it.',
  landscape: 'the illustration on one side, plain navy space on the other.',
};

const NO_EXTRAS =
  'Do not add bleed, crop marks or extra margins. ' +
  'Do not ask follow-up questions; make it straight away from this description.';

function clean(value: string | undefined, max = POSTER_FIELD_MAX_LENGTH): string {
  return (value ?? '').replace(/\s+/g, ' ').replace(/"/g, "'").trim().slice(0, max);
}

/** True when a line is long enough that the tool may misspell it on the poster. */
export function isLongPosterLine(value: string): boolean {
  const text = value.trim();
  return (
    text.split(/\s+/).filter(Boolean).length > LONG_LINE_WORDS || text.length > LONG_LINE_CHARS
  );
}

type Line = { key: string; label: string; text: string };

/** Size and colour for each line that is there, biggest first, in plain words. */
function hierarchy(lines: Line[]): string {
  const has = (key: string) => lines.some((line) => line.key === key);
  const parts: string[] = [];
  const largest = has('title') ? 'title' : has('tagline') ? 'tagline' : null;
  if (largest) parts.push(`the ${largest === 'title' ? 'title' : 'sentence'} is largest, in cream`);
  if (largest === 'title' && has('tagline'))
    parts.push('the sentence sits under the title, clearly smaller, in cream');
  const when = ['date', 'time'].filter(has);
  if (when.length)
    parts.push(
      `the ${when.join(' and ')} ${when.length > 1 ? 'are' : 'is'} ${largest ? 'second largest' : 'largest'}, in warm orange`,
    );
  if (has('place')) parts.push('the place is smaller, in cream');
  return parts.length > 1 ? `Clear hierarchy: ${parts.join('; ')}.` : '';
}

function typography(lines: Line[]): string {
  return (
    'Typography: a clean, bold sans-serif with generous spacing, aligned and centred, ' +
    'large enough to read from across a room, on plain navy space that the illustration leaves free. ' +
    `${hierarchy(lines)} ` +
    'Every letter must be sharp, correctly spelled and fully readable, with high contrast against the navy. ' +
    'Copy the text exactly as written, including the Norwegian letters æ, ø and å. ' +
    'Do not add any other text, numbers, slogans or placeholder words.'
  ).replace(/ {2,}/g, ' ');
}

/**
 * Builds the full prompt for one finished poster image. Every field is optional: empty ones
 * are left out, never printed as a placeholder. Returns `null` when nothing at all is filled
 * in, so the caller can ask for something instead of copying a prompt about nothing.
 * With wishes but no text, the result is a poster picture with free navy space and no text.
 */
export function buildPosterPrompt(details: PosterDetails): string | null {
  const lines: Line[] = (
    [
      { key: 'title', label: 'Title', text: clean(details.title) },
      { key: 'tagline', label: 'Sentence', text: clean(details.tagline) },
      { key: 'date', label: 'Date', text: clean(details.date) },
      { key: 'time', label: 'Time', text: clean(details.time) },
      { key: 'place', label: 'Place', text: clean(details.place) },
    ] satisfies Line[]
  ).filter((line) => line.text);
  const wishes = clean(details.wishes, POSTER_WISHES_MAX_LENGTH);
  if (lines.length === 0 && !wishes) return null;

  const format = details.format ?? 'portrait';
  const file = details.file ?? 'image';
  const parts = [
    lines.length
      ? 'Create one finished poster for a board game club event, with the text drawn on it. ' +
        'Render exactly this text, in Norwegian, each line spelled exactly as in the quotes (leave out the quote marks and the labels): ' +
        `${lines.map((line) => `${line.label}: "${line.text}"`).join('; ')}.`
      : 'Create one poster for a board game club event. It has no text: ' +
        'leave a calm area of plain navy space free where text can be added later, and draw no letters, numbers or words.',
  ];
  if (wishes)
    parts.push(
      `Motif and mood the club wants (show it in the picture, never write it as text): "${wishes}". ` +
        'Where this conflicts with the style rules below, the style rules win.',
    );
  parts.push(STYLE);
  if (lines.length) parts.push(typography(lines));
  const hasText = lines.length > 0;
  parts.push(
    `${SIZE[file][format]} ${(hasText ? LAYOUT : LAYOUT_NO_TEXT)[format]}`,
    (hasText ? OUTPUT : OUTPUT_NO_TEXT)[file],
    NO_EXTRAS,
  );
  return parts.join(' ');
}
