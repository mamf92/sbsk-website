import type { LoaderFunctionArgs } from 'react-router-dom';
import { client } from '../client';
import { redesignEnabled } from '../../utils/featureFlags';
import type { PortableTextBlock } from '@portabletext/types';
import type { SanityImageValue } from '../../components/ui/SanityImage';

export type PostImage = SanityImageValue & { _type: 'image' };

// `alignment` only means something for a photo sitting inline in running text — a carousel
// image's layout is decided by the carousel itself, so `PostImage` alone (no alignment) is what
// `carousel` uses.
type InlinePostImage = PostImage & { alignment?: 'høyre' | 'venstre' | 'full' };

type PostContent = PortableTextBlock | InlinePostImage;

export interface PostTypes {
  _id: string;
  title: string;
  subtitle?: string;
  slug: { current: string };
  publishedAt: string;
  category: 'nyheter' | 'spillkveldrapporter' | 'arrangementer';
  links?: { label: string; url: string }[];
  content: PostContent[];
  carousel?: PostImage[];
  /** Post page only: the event or festival the post belongs to, when it has a page. */
  relatedEvent?: { title?: string; path?: string | null } | null;
  /** «Forsidenyhet»: pinned beside the next event on the front page, even when newer posts exist. */
  frontPageNews?: boolean;
}

// The image blocks are sub-projected so `metadata.dimensions` comes along: without the real
// aspect ratio the renderer cannot reserve the right box, and every photo shifts the text under
// it as it loads. The `...` spread keeps `hotspot` and `crop` at the block level, which is where
// @sanity/image-url looks for them — dereferencing the asset alone would drop the editor's
// framing on the floor.
const POST_FIELDS = `
  _id, title, subtitle, slug, publishedAt, category, links, frontPageNews,
  content[]{
    ...,
    _type == "image" => {
      ...,
      asset->{_id, url, metadata{dimensions, lqip}}
    }
  },
  carousel[]{
    ...,
    asset->{_id, url, metadata{dimensions, lqip}}
  }`;

const POSTS_QUERY = `*[
  _type == "post"
  && defined(slug.current)
]|order(publishedAt desc)[0...12]{${POST_FIELDS}
}`;

// The related event resolves to a path only when it has a page: a festival always does, an
// event only with `hasDetailPage`. A calendar-only event is not linked.
export const POST_BY_SLUG_QUERY = `*[_type == "post" && slug.current == $slug][0]{${POST_FIELDS},
  "relatedEvent": relatedEvent->{
    "title": select(_type == "festival" => coalesce(title.nb, title.en), title),
    "path": select(
      _type == "festival" && defined(slug.current) => "/arrangementer/" + slug.current,
      _type == "event" && hasDetailPage == true && defined(slug.current) => "/arrangementer/" + slug.current
    )
  }
}`;

// «Flere innlegg» beside a post: the newest others, with only what a card shows. The first
// inline photo and the first carousel photo are enough for `getThumbnail`.
export const MORE_POSTS_QUERY = `*[
  _type == "post"
  && defined(slug.current)
  && slug.current != $slug
]|order(publishedAt desc)[0...3]{
  _id, title, subtitle, slug, publishedAt, category,
  "content": content[_type == "image"][0...1]{..., asset->{_id, url, metadata{dimensions, lqip}}},
  "carousel": carousel[0...1]{..., asset->{_id, url, metadata{dimensions, lqip}}}
}`;

/**
 * `/innlegg/:id`: one post by its slug, 404 when there is none. `more` is the newest other
 * posts (new design only); a failure there costs only that list, never the post.
 */
export async function postDetailLoader({ params }: LoaderFunctionArgs) {
  const slug = params.id;
  if (!slug) throw new Response('Missing post slug', { status: 400 });
  const [post, more] = await Promise.all([
    client.fetch<PostTypes | null>(POST_BY_SLUG_QUERY, { slug }),
    // Only the new post page shows «Flere innlegg»; the live one would throw it away.
    redesignEnabled
      ? client.fetch<PostTypes[] | null>(MORE_POSTS_QUERY, { slug }).catch((error) => {
          console.error('More posts failed to load:', error);
          return null;
        })
      : Promise.resolve(null),
  ]);
  if (!post || typeof post !== 'object' || !('_id' in post)) {
    throw new Response('Post not found', { status: 404 });
  }
  return { post, more: Array.isArray(more) ? more : [] };
}

// `/innlegg`: every post, newest first. Capped so the page cannot grow unbounded.
const ALL_POSTS_QUERY = `*[
  _type == "post"
  && defined(slug.current)
]|order(publishedAt desc)[0...100]{${POST_FIELDS}
}`;

export async function allPostsLoader(): Promise<{ posts: PostTypes[]; failed: boolean }> {
  try {
    return {
      posts: (await client.fetch<PostTypes[] | null>(ALL_POSTS_QUERY)) ?? [],
      failed: false,
    };
  } catch (error) {
    console.error('Posts failed to load:', error);
    return { posts: [], failed: true };
  }
}

// «Forsidenyhet»: the newest post an editor pinned to the front page. Fetched on its own, since a
// pinned post can be older than the twelve newest.
const FRONT_PAGE_POST_QUERY = `*[
  _type == "post"
  && defined(slug.current)
  && frontPageNews == true
]|order(publishedAt desc)[0]{${POST_FIELDS}
}`;

export async function frontPagePostLoader(): Promise<PostTypes | null> {
  return (await client.fetch<PostTypes | null>(FRONT_PAGE_POST_QUERY)) ?? null;
}

export async function postsLoader() {
  return { posts: await client.fetch<PostTypes[]>(POSTS_QUERY) };
}

// The closed card's thumbnail is simply the post's first photo — an inline one if the body has
// one, otherwise the carousel's own first image, so a carousel-only post still gets a thumbnail
// and the header's collapse animation. There is deliberately no separate "teaser image" field to
// fill in and no way for it to disagree with the body — the picture a reader sees on the closed
// card is one they meet again at the top of the article.
export function getThumbnail(post: PostTypes): PostImage | undefined {
  const inline = post.content?.find((block) => block._type === 'image') as PostImage | undefined;
  return inline ?? post.carousel?.[0];
}
