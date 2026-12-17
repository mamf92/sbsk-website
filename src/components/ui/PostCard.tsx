import { Link } from 'react-router-dom';
import Meeple from '../../assets/icons/symbols/meeple.svg?react';
import ArrowRight from '../../assets/icons/arrows/arrowright.svg?react';

export type PostCardVariant = 'lead' | 'row' | 'compact';

export type PostCardProps = {
  to: string;
  title: string;
  subtitle?: string;
  /** The category's name and the class that paints its colour (`bg-orange`, …). */
  category: { label: string; swatch: string };
  /** The date as shown («26. januar 2026») and its machine form for `<time>`. */
  date: { label: string; dateTime: string };
  /** A ready image URL, already cropped to the variant's shape. Without one the category colour shows. */
  image?: string | null;
  /** Lead only: the opening of the text. */
  excerpt?: string;
  /** «Ny»: a member has not seen this post yet. */
  fresh?: boolean;
  variant?: PostCardVariant;
  /** The title's heading level; a list under an `h2` wants `3`. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
  /** Router state for the link, e.g. to tell the post page it was opened from the list. */
  state?: unknown;
};

const frame =
  'lift-card text-darkestblue focus-visible:outline-focus-ring relative flex border border-black bg-white no-underline shadow-[var(--shadow-2)] focus-visible:outline-2 focus-visible:outline-offset-4 dark:border-white dark:bg-darkblue dark:text-white';

const thumbSizes: Record<PostCardVariant, string> = {
  lead: 'aspect-video w-full md:aspect-auto md:h-full',
  row: 'size-20 flex-none sm:size-28',
  compact: 'size-14 flex-none',
};

const titleSizes: Record<PostCardVariant, string> = {
  lead: 'text-h2',
  row: 'text-h3',
  compact: 'text-h4',
};

/**
 * One post as a link card, in the three sizes the new Innlegg pages use: `lead` for the newest
 * post at the top of /innlegg (photo beside the text, with an excerpt), `row` for the list under
 * it, and `compact` for «Flere innlegg» beside an article. The whole card is the link, and the
 * title is its name. The category's colour is the same as the pin on Oppslagstavla; a post with
 * no photo shows that colour with a meeple, so a column of rows never has a gap.
 */
export function PostCard({
  to,
  title,
  subtitle,
  category,
  date,
  image,
  excerpt,
  fresh = false,
  variant = 'row',
  headingLevel = 3,
  className = '',
  state,
}: PostCardProps) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  const lead = variant === 'lead';
  // A lead post without a photo gives the whole card to its text: a wide coloured block with a
  // meeple would be half the card saying nothing. A band of the category colour marks it instead.
  const thumb = image ? (
    <img
      src={image}
      alt=""
      loading={lead ? 'eager' : 'lazy'}
      className={`border-black object-cover dark:border-white ${thumbSizes[variant]} ${
        lead ? 'border-b md:border-r md:border-b-0' : 'border-r'
      }`}
    />
  ) : lead ? (
    <span
      aria-hidden="true"
      className={`h-2 w-full flex-none border-b border-black dark:border-white ${category.swatch}`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center border-r border-black text-white dark:border-white ${category.swatch} ${thumbSizes[variant]}`}
    >
      <Meeple className="size-1/2 fill-current opacity-80" />
    </span>
  );

  return (
    <Link
      to={to}
      state={state}
      className={`${frame} ${lead ? `flex-col ${image ? 'md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' : ''}` : 'items-stretch'} ${className}`}
    >
      {fresh && (
        <span className="font-heading bg-orange text-darkestblue absolute -top-3 -right-2 z-10 rotate-6 px-2 py-0.5 text-xs font-extrabold tracking-[0.12em] uppercase">
          Ny
        </span>
      )}
      {thumb}
      <span
        className={`flex min-w-0 flex-col ${
          lead ? 'gap-3 p-5 sm:p-6' : variant === 'row' ? 'gap-1 p-3 sm:p-4' : 'gap-0.5 px-3 py-2'
        }`}
      >
        <span className="font-body flex flex-wrap items-center gap-x-2 text-xs">
          <span
            aria-hidden="true"
            className={`size-2.5 border border-current ${category.swatch}`}
          />
          <span className="font-heading font-extrabold tracking-[0.14em] uppercase">
            {category.label}
          </span>
          {date.label && (
            <>
              <span aria-hidden="true">·</span>
              <time dateTime={date.dateTime}>{date.label}</time>
            </>
          )}
        </span>
        <Heading className={`font-heading font-extrabold ${titleSizes[variant]}`}>{title}</Heading>
        {subtitle && variant !== 'compact' && (
          <span className={`font-body ${lead ? 'text-lg' : 'line-clamp-2 text-sm'}`}>
            {subtitle}
          </span>
        )}
        {lead && excerpt && <span className="font-body text-sm opacity-90">{excerpt}</span>}
        {lead && (
          <span className="font-heading mt-auto inline-flex items-center gap-1.5 pt-1 text-sm font-bold">
            Les hele <ArrowRight aria-hidden="true" className="h-4 w-4 fill-current" />
          </span>
        )}
      </span>
    </Link>
  );
}

PostCard.displayName = 'PostCard';
