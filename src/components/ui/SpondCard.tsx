import type { ReactNode } from 'react';
import ExternalLink from '../../assets/icons/symbols/external-link.svg?react';
import { CopyCode } from './CopyCode';
import { buttonClasses } from './buttonClasses';

export type SpondCardLabels = {
  title: string;
  intro: string;
  /** The numbered steps. The last one ends with the code, which the card adds below it. */
  steps: [string, string, string];
  copy: { copy: string; copied: string; failed: string };
  action: string;
  newTab: string;
};

/**
 * «Følg oss på Spond»: how to join the club's Spond group, as three numbered steps, the group
 * code with a copy button, and an outline link out to Spond. A cream sheet on a hard shadow,
 * the same paper as the forms on Kontakt oss and Bli medlem, so the ink is darkestblue in both
 * themes. Text comes from the caller, so the card stays free of i18n.
 */
export function SpondCard({
  labels,
  code,
  href,
  headingLevel = 'h2',
  footer,
}: {
  labels: SpondCardLabels;
  code: string;
  /** Where the button goes: the group's invite link, or Spond's site. */
  href: string;
  headingLevel?: 'h2' | 'h3';
  /** Anything under the button, such as a note. */
  footer?: ReactNode;
}) {
  const Heading = headingLevel;
  return (
    <div className="bg-cream text-darkestblue shadow-4 border-2 border-black">
      <div className="surface-light flex flex-col gap-5 p-5 sm:p-7">
        <Heading className="font-heading text-h2 font-bold">{labels.title}</Heading>
        <p className="font-body text-lg">{labels.intro}</p>
        <ol className="font-body flex list-decimal flex-col gap-2 pl-6 text-base marker:font-bold">
          {labels.steps.map((step, i) => (
            <li key={step} className="pl-1">
              {step}
              {i === labels.steps.length - 1 ? (
                <div className="mt-3">
                  <CopyCode code={code} labels={labels.copy} />
                </div>
              ) : null}
            </li>
          ))}
        </ol>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses({
            variant: 'outline',
            size: 'lg',
            className: 'w-full gap-2 sm:w-fit',
          })}
        >
          {labels.action}
          <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
          <span className="sr-only"> {labels.newTab}</span>
        </a>
        {footer}
      </div>
    </div>
  );
}

SpondCard.displayName = 'SpondCard';
