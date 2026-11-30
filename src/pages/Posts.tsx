import { useMemo, useState } from 'react';
import { Link, useLoaderData, useNavigationType, useSearchParams } from 'react-router-dom';
import { toPlainText, type PortableTextBlock } from '@portabletext/react';
import type { PostTypes } from '../sanity/queryHelpers/posts';
import { PageTitleBand } from '../components/ui/PageTitleBand';
import { PostCard } from '../components/ui/PostCard';
import { Button } from '../components/ui/Buttons';
import { Chip, type ChipCategory } from '../components/ui/Chip';
import { Divider } from '../components/ui/Divider';
import EmptyState from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { buttonClasses } from '../components/ui/buttonClasses';
import { postCardProps } from '../components/sections/redesign/postCardProps';
import { useAuth } from '../hooks/authContext/authContext';
import { useUnreadPosts } from '../hooks/useUnreadPosts';
import { memberPortalEnabled } from '../utils/featureFlags';
import { TIME_ZONE } from '../utils/eventDateFormat';

type CategoryFilter = 'alle' | PostTypes['category'];

const FILTERS: { value: CategoryFilter; label: string; chip: ChipCategory }[] = [
  { value: 'alle', label: 'Alle', chip: 'neutral' },
  { value: 'nyheter', label: 'Nyheter', chip: 'nyheter' },
  { value: 'spillkveldrapporter', label: 'Spillkveldrapporter', chip: 'spillkveld' },
  { value: 'arrangementer', label: 'Arrangementer', chip: 'arrangementer' },
];
const CATEGORY_VALUES = new Set<string>(FILTERS.map((filter) => filter.value));

/** Tells the post page the reader came from this list, so «Alle innlegg» can step back to it. */
const FROM_LIST = { fromPostList: true };

const count = (n: number) => `${n} innlegg`;

/** The year a post was published, in Oslo: a post at 00:30 on 1 January belongs to the new year. */
function osloYear(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('en-GB', { year: 'numeric', timeZone: TIME_ZONE });
}

/**
 * `/innlegg` in the new design (behind `redesignEnabled`; see docs/plans/redesign-innlegg.md).
 * The newest post leads as a wide card, the rest follow as rows grouped by year. Category and
 * search live in the URL (`?kategori=nyheter`, `?q=bgm`), as on «Alle arrangementer», and a
 * filtered list drops the lead so it reads as plain results.
 */
export default function Posts() {
  const { posts, failed } = useLoaderData() as { posts: PostTypes[]; failed: boolean };
  const [params, setParams] = useSearchParams();
  const { isAuthenticated, user } = useAuth();
  const isNew = useUnreadPosts(memberPortalEnabled && isAuthenticated && !!user);

  const q = params.get('q') ?? '';
  // The field keeps its own value: a URL update runs as a transition, so binding the input
  // straight to `q` would drop fast keystrokes.
  const [text, setText] = useState(q);
  // Typing replaces the URL a step behind the field, so only another kind of navigation (Back,
  // a chip, a link to /innlegg) may write the URL's search back into the field.
  const navigationType = useNavigationType();
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    setSyncedQ(q);
    if (navigationType !== 'REPLACE' && q !== text) setText(q);
  }
  const rawCategory = params.get('kategori') ?? 'alle';
  const category = (CATEGORY_VALUES.has(rawCategory) ? rawCategory : 'alle') as CategoryFilter;
  const needle = q.trim().toLowerCase();
  const filtered = !!needle || category !== 'alle';

  function update(changes: Record<string, string | null>, replace = false) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace, preventScrollReset: true });
  }

  function reset() {
    setText('');
    update({ q: null, kategori: null });
  }

  const haystacks = useMemo(
    () =>
      new Map(
        posts.map((post) => [
          post._id,
          [
            post.title,
            post.subtitle ?? '',
            toPlainText(
              (post.content ?? []).filter(
                (block): block is PortableTextBlock => block._type === 'block',
              ),
            ),
          ]
            .join(' ')
            .toLowerCase(),
        ]),
      ),
    [posts],
  );

  // The loader already sorts newest first.
  const shown = posts
    .filter((post) => category === 'alle' || post.category === category)
    .filter((post) => !needle || haystacks.get(post._id)?.includes(needle));
  const lead = filtered ? undefined : shown[0];
  const rest = lead ? shown.slice(1) : shown;
  const years: { year: string; posts: PostTypes[] }[] = [];
  for (const post of rest) {
    const year = osloYear(post.publishedAt);
    const group = years.at(-1);
    if (group && group.year === year) group.posts.push(post);
    else years.push({ year, posts: [post] });
  }

  return (
    <div className="dark:bg-darkestblue min-h-[60vh] bg-white">
      <PageTitleBand
        width="content"
        title="Innlegg"
        intro="Nyheter, rapporter fra spillkveldene og bilder fra det som skjer i klubben."
      />

      <div className="max-w-content text-darkestblue mx-auto flex flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8 dark:text-white">
        {failed ? (
          <EmptyState
            variant="inline"
            title="Kunne ikke laste innlegg"
            body="Vi fikk ikke hentet innleggene akkurat nå. Prøv å laste siden på nytt om litt."
          />
        ) : posts.length === 0 ? (
          <EmptyState
            variant="inline"
            title="Ingen innlegg ennå"
            body="Klubben har ikke skrevet noe her ennå. Se hva som skjer i kalenderen."
            action={
              <Link to="/kalender" className={buttonClasses({ variant: 'primary', size: 'md' })}>
                Til kalenderen
              </Link>
            }
          />
        ) : (
          <>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div
                role="group"
                aria-label="Kategori"
                className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
              >
                {FILTERS.map((filter) => (
                  <Chip
                    key={filter.value}
                    className="flex-none normal-case"
                    category={filter.chip}
                    active={category === filter.value}
                    aria-pressed={category === filter.value}
                    onClick={() =>
                      update({ kategori: filter.value === 'alle' ? null : filter.value })
                    }
                  >
                    {filter.label}
                  </Chip>
                ))}
              </div>
              <form role="search" className="md:w-72" onSubmit={(event) => event.preventDefault()}>
                <Input
                  type="search"
                  icon="search"
                  aria-label="Søk i innlegg"
                  placeholder="Søk i innlegg"
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value);
                    update({ q: event.target.value }, true);
                  }}
                />
              </form>
            </div>

            {/* Always in the DOM, so a screen reader announces the count when a filter is set. */}
            <div
              role="status"
              className={
                filtered ? 'font-body flex flex-wrap items-center justify-between gap-3' : 'sr-only'
              }
            >
              {filtered && (
                <>
                  <span>
                    <strong>{count(shown.length)}</strong>
                    {needle && <> for «{q.trim()}»</>}
                    {category !== 'alle' && (
                      <> i {FILTERS.find((f) => f.value === category)?.label.toLowerCase()}</>
                    )}
                  </span>
                  <Button variant="tertiary" size="sm" icon="backspace" onClick={reset}>
                    Nullstill
                  </Button>
                </>
              )}
            </div>

            {shown.length === 0 && (
              <EmptyState
                variant="inline"
                title="Ingen innlegg passer"
                body="Prøv et annet ord, eller se alle innleggene."
              />
            )}

            {lead && (
              <section aria-label="Nyeste innlegg">
                <PostCard
                  {...postCardProps(lead, 'lead')}
                  variant="lead"
                  headingLevel={2}
                  state={FROM_LIST}
                  fresh={isNew(lead)}
                />
              </section>
            )}

            {years.map((group) => (
              <section
                key={group.year}
                aria-label={group.year || 'Uten dato'}
                className="flex flex-col gap-3"
              >
                <Divider>
                  <span>{group.year || 'Uten dato'}</span>
                  <span>{count(group.posts.length)}</span>
                </Divider>
                <ul className="flex flex-col gap-4">
                  {group.posts.map((post) => (
                    <li key={post._id} className="flex">
                      <PostCard
                        {...postCardProps(post, 'row')}
                        className="w-full"
                        headingLevel={2}
                        state={FROM_LIST}
                        fresh={isNew(post)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
