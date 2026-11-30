import { toPlainText } from '@portabletext/react';
import type { PortableTextBlock } from '@portabletext/types';
import type { PostTypes } from '../sanity/queryHelpers/posts';

/**
 * The opening of a post as plain text, cut at a word and ended with « …» when it runs past
 * `length`. Only body paragraphs count: headings, quotes and photos would read oddly in a teaser.
 */
export function postExcerpt(post: Pick<PostTypes, 'content'>, length: number): string {
  const blocks = (post.content ?? []).filter(
    (block): block is PortableTextBlock =>
      block._type === 'block' && (block as { style?: string }).style === 'normal',
  );
  const plain = toPlainText(blocks).replace(/\s+/g, ' ').trim();
  return plain.length > length ? `${plain.slice(0, length).replace(/\s+\S*$/, '')} …` : plain;
}
