import { NavLink } from 'react-router-dom';
import { navLinkClasses } from './Link';

export interface PortalTab {
  to: string;
  label: string;
  /** Match the path exactly (the portal's index tab). */
  end?: boolean;
  /** Something waiting behind the tab («Meldinger 3»). Hidden at 0. */
  count?: number;
}

/**
 * The tab row under a portal's top band (Styreportal, Min side). Real links to nested routes,
 * so each tab has its own URL; NavLink sets `aria-current="page"`, which `navLinkClasses`
 * styles.
 */
export function PortalTabs({ label, tabs }: { label: string; tabs: readonly PortalTab[] }) {
  return (
    <nav aria-label={label} className="border-b border-gray-300 dark:border-white/20">
      <ul className="max-w-content mx-auto flex w-full gap-6 overflow-x-auto px-4 py-3">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink
              to={tab.to}
              end={tab.end}
              className={`${navLinkClasses} text-darkblue whitespace-nowrap dark:text-white`}
            >
              {tab.label}
              {tab.count ? (
                <>
                  {' '}
                  <span className="bg-orange text-darkestblue font-body ml-1 inline-flex min-w-5 items-center justify-center px-1.5 text-xs font-bold">
                    {tab.count}
                    <span className="sr-only"> nye</span>
                  </span>
                </>
              ) : null}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
