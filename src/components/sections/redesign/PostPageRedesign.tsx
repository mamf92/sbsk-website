import * as React from 'react';
import { PortableText } from '@portabletext/react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { PostTypes } from '../../../sanity/queryHelpers/posts';
import { printComponents } from '../../../sanity/editors/printPortableTextComponents';
import { arrangePostContent } from '../../../sanity/editors/arrangePostContent';
import { Carousel } from '../../ui/Carousel';
import { EventHeroBand } from '../../ui/EventHeroBand';
import { Eyebrow } from '../../ui/Eyebrow';
import { PostCard } from '../../ui/PostCard';
import { PostLinkButtons } from '../../ui/PostLinkButtons';
import { TextLink } from '../../ui/TextLink';
import { formatDate, parseInstant } from '../../../utils/eventDateFormat';
import { resolvePostLinks } from '../../../utils/postLinks';
import { postCategory } from './eventStyles';
import { postCardProps } from './postCardProps';

const SITE = 'Stavanger Brettspillklubb';

/**
 * One post in the new design (`redesignEnabled`; see docs/plans/redesign-innlegg.md). The same
 * navy hero as an event page, then the article in reading width with «Flere innlegg» beside it
 * (below it on a phone), so a reader who came from a shared link has somewhere to go next. No
 * photo in the hero: the first photo already opens the article.
 */
export function PostPageRedesign({ post, more }: { post: PostTypes; more: PostTypes[] }) {
  const links = resolvePostLinks(post.links);
  const relatedPath = post.relatedEvent?.path;
  const published = parseInstant(post.publishedAt);
  const category = postCategory(post.category);
  const location = useLocation();
  const navigate = useNavigate();
  // Opened from /innlegg: going back restores the reader's filter, search and scroll.
  const fromList = (location.state as { fromPostList?: boolean } | null)?.fromPostList === true;

  React.useEffect(() => {
    document.title = `${post.title} · ${SITE}`;
    return () => {
      document.title = SITE;
    };
  }, [post.title]);

  return (
    <div className="dark:bg-darkestblue bg-white">
      <EventHeroBand
        back={{
          to: '/innlegg',
          label: 'Alle innlegg',
          onClick: fromList
            ? (event) => {
                event.preventDefault();
                navigate(-1);
              }
            : undefined,
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Eyebrow>{category.label}</Eyebrow>
          {published && (
            <time
              dateTime={post.publishedAt}
              className="font-heading text-sm font-bold text-white/80"
            >
              {formatDate(published, 'nb')}
            </time>
          )}
        </div>
        <h1 className="font-heading text-section max-w-[24ch] font-extrabold">{post.title}</h1>
        {post.subtitle?.trim() && (
          <p className="font-body max-w-[60ch] text-lg text-white/90">{post.subtitle.trim()}</p>
        )}
      </EventHeroBand>

      <div
        className={`max-w-shell text-darkestblue mx-auto grid gap-10 px-4 py-8 sm:px-6 lg:py-12 dark:text-white ${
          more.length ? 'lg:grid-cols-[minmax(0,1fr)_22rem]' : ''
        }`}
      >
        <article aria-label={post.title} className="flex max-w-[68ch] min-w-0 flex-col gap-6">
          {post.carousel && post.carousel.length > 0 && (
            // Keyed by post, so moving to another post starts its photos from the first.
            <Carousel
              key={post._id}
              images={post.carousel}
              label={`Bilder fra «${post.title}»`}
              frame="print"
            />
          )}
          {post.content?.length ? (
            <div className="sbsk-rt font-body flow-root text-lg">
              <PortableText value={arrangePostContent(post.content)} components={printComponents} />
            </div>
          ) : null}
          {(links.length > 0 || relatedPath) && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-current pt-5">
              <PostLinkButtons links={links} variant="primary" size="md" />
              {relatedPath && (
                <TextLink to={relatedPath}>
                  Les om {post.relatedEvent?.title ?? 'arrangementet'}
                </TextLink>
              )}
            </div>
          )}
        </article>

        {more.length > 0 && (
          <aside
            aria-labelledby="flere-innlegg"
            className="flex h-fit flex-col gap-4 lg:sticky lg:top-6"
          >
            <div className="font-heading tracking-heading flex items-baseline justify-between gap-3 border-b border-current pb-1.5 text-xs font-bold uppercase">
              <h2 id="flere-innlegg">Flere innlegg</h2>
              <span className="tracking-normal normal-case">
                <TextLink to="/innlegg">Alle innlegg</TextLink>
              </span>
            </div>
            <ul className="flex flex-col gap-4">
              {more.map((other) => (
                <li key={other._id} className="flex">
                  <PostCard
                    {...postCardProps(other, 'compact')}
                    variant="compact"
                    className="w-full"
                  />
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}
