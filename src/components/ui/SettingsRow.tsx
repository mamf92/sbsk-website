import { useId, type ReactNode } from 'react';

/**
 * One row of a settings page: the heading and a sentence on the left, the controls on the
 * right, a hairline above. A list of rows instead of a grid of boxes, so no setting is ever a
 * lone half-width box (docs/plans/redesign-member-portal.md). On a phone the two halves stack.
 */
export function SettingsRow({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="grid gap-4 border-t border-black py-6 first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-10 dark:border-white/30"
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className="font-heading text-h3 font-bold">
          {title}
        </h2>
        {description && (
          <p className="font-body text-sm text-gray-500 dark:text-white/70">{description}</p>
        )}
      </div>
      <div className="font-body flex min-w-0 flex-col items-start gap-3">{children}</div>
    </section>
  );
}

SettingsRow.displayName = 'SettingsRow';
