import type { ReactNode } from 'react';

/**
 * The navy title band at the top of a page in the new design (/kalender, /innlegg, /våre-spill):
 * the page's one h1, what the page is for in a sentence, and room on the right for the page's
 * own actions.
 *
 * `art` is an optional text-free illustration in the house style (docs/IMAGE_DESIGN_LANGUAGE.md),
 * painted on the same navy as the band. On a wide screen it fills the right half and fades into
 * the band, so the title keeps the plain navy on the left; on a phone it is a short strip under
 * the text, cropped to the objects on its right. Decorative either way, so `alt=""`.
 * `children` go under the intro, for a short note that belongs to the title (a discount, a rule).
 */
export function PageTitleBand({
  title,
  intro,
  actions,
  art,
  children,
  width = 'shell',
}: {
  title: string;
  /** Match the column below: `content` for a page that is one reading-width list. */
  width?: 'shell' | 'content';
  intro?: string;
  actions?: ReactNode;
  art?: string;
  children?: ReactNode;
}) {
  return (
    <section className="bg-darkblue surface-dark dot-pattern relative overflow-hidden text-white">
      {art && (
        <img
          src={art}
          alt=""
          fetchPriority="high"
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[58%] [mask-image:linear-gradient(to_right,transparent,black_40%)] object-cover object-[65%_45%] lg:block"
        />
      )}
      <div
        className={`${width === 'content' ? 'max-w-content' : 'max-w-shell'} relative mx-auto flex flex-col gap-5 px-4 py-8 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:py-10`}
      >
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-poster font-extrabold">{title}</h1>
          {intro && <p className="font-body max-w-[60ch] text-lg text-white/90">{intro}</p>}
          {children}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
      {art && (
        <img
          src={art}
          alt=""
          className="pointer-events-none relative -mt-6 block h-32 w-full [mask-image:linear-gradient(to_bottom,transparent,black_30%)] object-cover object-[85%_50%] sm:h-40 lg:hidden"
        />
      )}
    </section>
  );
}

PageTitleBand.displayName = 'PageTitleBand';
