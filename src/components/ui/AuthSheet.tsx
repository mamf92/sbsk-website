import type { ReactNode } from 'react';
import { Eyebrow } from './Eyebrow';

/**
 * Paper on a band for the account pages (sign-in, sign-up, forgotten password, two-factor):
 * the page's title and a line on the navy band, the form on a cream sheet with a hard shadow,
 * like Bli medlem and Kontakt oss. `aside` is what the page offers besides the form (perks, the
 * card picture, the steps); on a phone it follows the form, so the form comes right after the
 * title. docs/plans/redesign-member-portal.md decision 10, redesign-board-portal.md decision 9.
 */
export function AuthSheet({
  eyebrow,
  title,
  intro,
  sheetTitle,
  aside,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  sheetTitle: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bg-darkblue surface-dark dot-pattern w-full text-white">
      <div className="max-w-shell mx-auto grid items-start gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-8 lg:py-16">
        <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-1">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="font-heading text-display font-bold">{title}</h1>
          {intro && (
            <div className="font-body flex max-w-[60ch] flex-col gap-3 text-lg text-white/90">
              {intro}
            </div>
          )}
        </div>
        <div className="bg-cream text-darkestblue shadow-4 surface-light border-2 border-black lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="flex flex-col gap-1 p-5 pb-0 sm:p-7 sm:pb-0">
            <h2 className="font-heading text-h2 font-bold">{sheetTitle}</h2>
          </div>
          <div className="flex flex-col gap-5 p-5 sm:p-7">{children}</div>
        </div>
        {aside && <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-2">{aside}</div>}
      </div>
    </section>
  );
}

AuthSheet.displayName = 'AuthSheet';
