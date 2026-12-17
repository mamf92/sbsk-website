import { Avatar } from './Avatar';

/**
 * One person on a page about people: a square portrait (or initials), the name, a role and a
 * short bio. Used for the board on Om oss in the new design. A row, not a tall card, so one
 * person reads as a list entry rather than a lone box, and eight still fit a phone.
 *
 * The card cannot be pressed, so it rests on `--shadow-3` and never lifts. The shadow takes the
 * band's colour (`--hard-shadow-color`): navy on cream, white on a dark band.
 */
export function PersonCard({
  name,
  role,
  bio,
  imageUrl,
  headingLevel = 'h3',
}: {
  name: string;
  role?: string;
  bio?: string;
  imageUrl?: string;
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  return (
    <article className="dark:bg-darkestblue text-darkestblue flex w-full items-start gap-4 border border-black bg-white p-4 shadow-[var(--shadow-3)] dark:border-white/40 dark:text-white">
      {/* The name is the heading beside it, so the portrait is not announced a second time. */}
      <Avatar name={name} src={imageUrl} size="xl" aria-hidden="true" role="presentation" />
      <div className="flex min-w-0 flex-col gap-1">
        <Heading className="font-heading text-h3 font-extrabold">{name}</Heading>
        {role && (
          <span className="font-heading tracking-heading text-xs font-bold uppercase opacity-70">
            {role}
          </span>
        )}
        {bio && <p className="font-body mt-1">{bio}</p>}
      </div>
    </article>
  );
}

PersonCard.displayName = 'PersonCard';
