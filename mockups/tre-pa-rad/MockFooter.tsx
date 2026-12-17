import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { DiceLogo } from '../../src/components/ui/DiceLogo';
import type { DiceLogoHandle } from '../../src/components/ui/DiceLogo';
import { navLinkClassesBody, linkClassesInherit } from '../../src/components/ui/Link';
import { Button } from '../../src/components/ui/Buttons';
import ExternalLink from '../../src/assets/icons/symbols/external-link.svg?react';

// The footer of /v2/ as built in PR #419/#420 (src/components/layout/FooterRedesign.tsx), copied
// for the mockup with one change: a `game` slot. On a wide screen the game sits in the brand
// column under the dice, in the space the lists leave empty; on a phone it comes after the lists,
// so links stay first. It is last in the DOM, so the keyboard reaches it after every link.

const footerLink = `${navLinkClassesBody} leading-8`;
const onBandHover = 'not-disabled:hover:bg-white! not-disabled:hover:text-darkestblue!';

function FooterList({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <nav aria-labelledby={id} className="flex flex-col gap-2">
      <h2
        id={id}
        className="font-heading text-xs font-bold tracking-[0.16em] text-white/70 uppercase"
      >
        {title}
      </h2>
      <ul className="flex flex-col items-start">{children}</ul>
    </nav>
  );
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${footerLink} inline-flex items-center gap-1.5`}
    >
      {children}
      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="sr-only"> (åpnes i ny fane)</span>
    </a>
  );
}

export function MockFooter({
  game,
  gameClassName = '',
  diceRef,
}: {
  game?: ReactNode;
  /** Where the game's grid item goes on each screen size. */
  gameClassName?: string;
  diceRef?: React.Ref<DiceLogoHandle>;
}) {
  return (
    <footer
      lang="nb"
      className="bg-darkestblue surface-dark border-orange font-body w-full border-t-4 text-white"
    >
      <div className="max-w-shell mx-auto grid grid-cols-2 gap-x-6 gap-y-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:py-10">
        <div className="col-span-2 flex items-center gap-2.5 self-start lg:col-span-1 lg:col-start-1 lg:row-start-1">
          <DiceLogo ref={diceRef} size={40} />
          <NavLink
            to="/"
            end
            className="font-heading focus-visible:outline-focus-ring text-xl font-extrabold text-white no-underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Stavanger Brettspillklubb
          </NavLink>
        </div>

        <div className="lg:row-span-2">
          <FooterList id="footer-club-heading" title="Klubben">
            {['Bli medlem nå!', 'Kalender', 'Brettspill', 'Om oss', 'Kontakt oss', 'Logg inn'].map(
              (label, i) => (
                <li key={label}>
                  <NavLink to={`/${i}`} className={`${footerLink} ${i ? '' : 'font-bold'}`}>
                    {label}
                  </NavLink>
                </li>
              ),
            )}
          </FooterList>
        </div>

        <div className="lg:row-span-2">
          <FooterList id="footer-partner-heading" title="Partnere">
            <li>
              <NavLink to="/partnere" className={footerLink}>
                Våre partnere
              </NavLink>
            </li>
            <li>
              <External href="https://www.outland.no/">Outland.no</External>
            </li>
            <li>
              <Link to="/spill" className={footerLink}>
                Kjøp spill med rabatt
              </Link>
            </li>
            <li>
              <Link to="/kontakt" className={footerLink}>
                Bli støttespiller
              </Link>
            </li>
          </FooterList>
        </div>

        <div className="col-span-2 lg:col-span-1 lg:row-span-2">
          <FooterList id="footer-contact-heading" title="Kontakt">
            <li>
              <a href="mailto:sbsklubb@hotmail.com" className={footerLink}>
                sbsklubb@hotmail.com
              </a>
            </li>
            <li>
              <External href="https://www.facebook.com/">Facebook-gruppa vår</External>
            </li>
          </FooterList>
        </div>

        {game && (
          <div
            className={`col-span-2 lg:col-span-1 lg:col-start-1 lg:row-start-2 ${gameClassName}`}
          >
            {game}
          </div>
        )}
      </div>

      <div className="border-t border-white/20">
        <div className="max-w-shell mx-auto flex flex-col gap-4 px-4 py-4 sm:px-6 md:flex-row-reverse md:items-center md:justify-between">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" icon="motion" className={onBandHover}>
              Reduser animasjoner
            </Button>
            <Button variant="outline" size="sm" className={onBandHover}>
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
    </footer>
  );
}
