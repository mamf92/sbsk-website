import type { ReactNode } from 'react';

/**
 * A short cream note dropped on a navy title band: one fact that belongs to the page's title,
 * such as the members' discount on Brettspill. Paper on a band (docs/DESIGN_LANGUAGE.md): cream,
 * a black hairline, the orange accent shadow, slightly crooked like the notes on the front page.
 */
export function PaperNote({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-cream text-darkestblue surface-light font-body tilt-left mt-2 flex w-fit max-w-full items-start gap-2.5 border border-black px-3 py-2 shadow-[var(--shadow-accent-2)]">
      {icon && <span className="flex h-6 flex-none items-center">{icon}</span>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">{children}</div>
    </div>
  );
}

PaperNote.displayName = 'PaperNote';
