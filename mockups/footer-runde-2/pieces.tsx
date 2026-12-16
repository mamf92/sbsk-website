import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { DiceLogo } from '../../src/components/ui/DiceLogo';
import { navLinkClassesBody, linkClassesInherit } from '../../src/components/ui/Link';
import { Button } from '../../src/components/ui/Buttons';
import ExternalLink from '../../src/assets/icons/symbols/external-link.svg?react';
import { LISTS } from './links';

// The footer's links, labels and order exactly as on /v2/ (FooterRedesign, PR #419). The
// mockup routes go nowhere; the real targets stay as they are.

export type Ink = 'light' | 'dark' | 'theme';

/** Link ink for the band: `light` = white on navy, `dark` = navy on orange or cream, `theme` = navy in light mode, white in dark. */
function linkClass(ink: Ink) {
  // `!` on the rule colour: navLinkClassesBody already sets an orange rule, and two `after:bg-*`
  // utilities are decided by emit order, not by the order written here.
  const tone =
    ink === 'light'
      ? ''
      : ink === 'dark'
        ? 'text-darkestblue after:bg-darkestblue!'
        : 'text-darkestblue after:bg-darkestblue! dark:text-white dark:after:bg-orange!';
  return `${navLinkClassesBody} leading-8 lg:whitespace-nowrap ${tone}`;
}

function titleClass(ink: Ink) {
  return ink === 'light'
    ? 'text-white/70'
    : ink === 'dark'
      ? 'text-darkestblue/80'
      : 'text-darkestblue/80 dark:text-white/70';
}

export function FooterList({
  list,
  ink,
  className = '',
  split = false,
  always = false,
}: {
  list: keyof typeof LISTS;
  ink: Ink;
  className?: string;
  /** Two columns of links below `lg`, so a long list does not run down a phone. */
  split?: boolean;
  /** With `split`: two columns on every screen size. */
  always?: boolean;
}) {
  const { title, items } = LISTS[list];
  const id = `footer-${list}`;
  const link = linkClass(ink);
  return (
    <nav aria-labelledby={id} className={`flex flex-col gap-2 ${className}`}>
      <h2
        id={id}
        className={`font-heading text-xs font-bold tracking-[0.16em] uppercase ${titleClass(ink)}`}
      >
        {title}
      </h2>
      <ul
        className={
          split
            ? `grid grid-cols-2 gap-x-4 ${always ? '' : 'lg:flex lg:flex-col lg:items-start'}`
            : 'flex flex-col items-start'
        }
      >
        {items.map((item) => (
          <li key={item.label}>
            {item.to ? (
              <NavLink to={item.to} className={`${link} ${item.bold ? 'font-bold' : ''}`}>
                {item.label}
              </NavLink>
            ) : item.href?.startsWith('mailto:') ? (
              <a href={item.href} className={link}>
                {item.label}
              </a>
            ) : (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${link} inline-flex items-center gap-1.5`}
              >
                {item.label}
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="sr-only"> (åpnes i ny fane)</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The dice and the wordmark. `tile` puts the orange die on a navy tile, for a band where an
 * orange die would vanish (the orange footer).
 */
export function Brand({
  ink,
  tile = false,
  children,
}: {
  ink: Ink;
  tile?: boolean;
  children?: ReactNode;
}) {
  const word =
    ink === 'light'
      ? 'text-white'
      : ink === 'dark'
        ? 'text-darkestblue'
        : 'text-darkestblue dark:text-white';
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className={tile ? 'bg-darkestblue inline-flex p-1' : 'inline-flex'}>
        <DiceLogo size={tile ? 34 : 40} />
      </span>
      <NavLink
        to="/"
        end
        className={`font-heading focus-visible:outline-focus-ring min-w-0 text-xl font-extrabold no-underline focus-visible:outline-2 focus-visible:outline-offset-2 ${word}`}
      >
        Stavanger Brettspillklubb
      </NavLink>
      {children}
    </div>
  );
}

const onNavyHover = 'not-disabled:hover:bg-white! not-disabled:hover:text-darkestblue!';

/**
 * The bottom strip: copyright, legal links, the two settings. `band` gives it its own
 * darkest-navy fill, for footers whose main band is light or orange; otherwise it is the
 * hairline strip of today's footer.
 */
export function BottomStrip({ band = false }: { band?: boolean }) {
  return (
    <div
      className={
        band ? 'bg-darkestblue surface-dark text-white' : 'border-t border-white/20 text-white'
      }
    >
      <div className="max-w-shell mx-auto flex flex-col gap-4 px-4 py-4 sm:px-6 md:flex-row-reverse md:items-center md:justify-between">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" icon="motion" className={onNavyHover}>
            Reduser animasjoner
          </Button>
          <Button variant="outline" size="sm" className={onNavyHover}>
            Lagre siden som app
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/85">
          <p>&copy; 2026 Stavanger Brettspillklubb</p>
          <a href="#personvern" className={`${linkClassesInherit} inline-block py-3 underline`}>
            Personvern
          </a>
          <a href="#vilkar" className={`${linkClassesInherit} inline-block py-3 underline`}>
            Vilkår
          </a>
        </div>
      </div>
    </div>
  );
}
