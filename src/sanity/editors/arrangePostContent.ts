import type { PortableTextBlock } from '@portabletext/react';
import type { SanityImageValue } from '../../components/ui/SanityImage';

/**
 * How the new post page lays out the photos an editor put in the body text. Editors only choose
 * «høyre», «venstre» or «full» per photo; this decides what actually works on a wide screen, so
 * a post with one line of text never shows a lone half-width photo beside empty space.
 *
 * 1. Two or more photos in a row become one row of prints side by side.
 * 2. A single photo floats beside the text, on the editor's side, only when at least
 *    `FLOAT_MIN_CHARS` of text follow it before the next photo. Otherwise it is full width.
 */

/** About four lines beside a photo at reading width: less leaves the photo hanging. */
export const FLOAT_MIN_CHARS = 350;

export type PostImageBlock = SanityImageValue & {
  _type: 'image';
  _key: string;
  alignment?: 'høyre' | 'venstre' | 'full';
  /** Set here, never by an editor: whether the photo floats beside the text. */
  layout?: 'float' | 'full';
};

export type PhotoRowBlock = {
  _type: 'photoRow';
  _key: string;
  images: PostImageBlock[];
};

type Block = PortableTextBlock | PostImageBlock | PhotoRowBlock | { _type: string; _key?: string };

const isImage = (block: Block): block is PostImageBlock => block._type === 'image';

function textLength(block: Block): number {
  if (block._type !== 'block') return 0;
  const children = (block as PortableTextBlock).children ?? [];
  return children.reduce(
    (sum, child) => sum + (typeof child.text === 'string' ? child.text.length : 0),
    0,
  );
}

export function arrangePostContent(content: Block[]): Block[] {
  const out: Block[] = [];
  for (let i = 0; i < content.length; i++) {
    const block = content[i];
    if (!isImage(block)) {
      out.push(block);
      continue;
    }
    const run: PostImageBlock[] = [block];
    while (i + 1 < content.length && isImage(content[i + 1])) {
      run.push(content[i + 1] as PostImageBlock);
      i++;
    }
    if (run.length > 1) {
      out.push({ _type: 'photoRow', _key: `row-${run[0]._key}`, images: run });
      continue;
    }
    let following = 0;
    for (let j = i + 1; j < content.length && !isImage(content[j]); j++) {
      following += textLength(content[j]);
    }
    const wantsFloat = (block.alignment ?? 'høyre') !== 'full';
    const layout = wantsFloat && following >= FLOAT_MIN_CHARS ? 'float' : 'full';
    out.push(Object.assign({}, block, { layout }) as PostImageBlock);
  }
  return out;
}
