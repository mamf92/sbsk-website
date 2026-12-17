import type { PostCardProps, PostCardVariant } from '../../ui/PostCard';
import { getThumbnail, type PostTypes } from '../../../sanity/queryHelpers/posts';
import { urlFor } from '../../../sanity/sanityImageUrl';
import { formatDate, parseInstant } from '../../../utils/eventDateFormat';
import { postExcerpt } from '../../../utils/postExcerpt';
import { postCategory } from './eventStyles';

// Twice the largest size each variant is drawn at, so the photo stays sharp on a retina screen.
const IMAGE_SIZE: Record<PostCardVariant, [number, number]> = {
  lead: [1000, 640],
  row: [224, 224],
  compact: [112, 112],
};

/** A Sanity post as `PostCard` props: link, category colour, date, cropped photo, excerpt. */
export function postCardProps(
  post: PostTypes,
  variant: PostCardVariant,
): Omit<PostCardProps, 'variant'> {
  const category = postCategory(post.category);
  const thumbnail = getThumbnail(post);
  const [width, height] = IMAGE_SIZE[variant];
  const published = parseInstant(post.publishedAt);
  return {
    to: `/innlegg/${post.slug.current}`,
    title: post.title,
    subtitle: post.subtitle?.trim() || undefined,
    category: { label: category.label, swatch: category.pin },
    // A post written through the API may lack a valid date; the card still shows.
    date: {
      label: published ? formatDate(published, 'nb') : '',
      dateTime: post.publishedAt ?? '',
    },
    image: thumbnail
      ? urlFor(thumbnail).width(width).height(height).fit('crop').auto('format').url()
      : null,
    excerpt: variant === 'lead' ? postExcerpt(post, 260) : undefined,
  };
}
