import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { DiceLogo } from '../ui/DiceLogo';
import { linkClassesInherit, navLinkClassesBody } from '../ui/Link';
import { Button } from '../ui/Buttons';
import { InstallGuideDialog } from '../ui/InstallGuideDialog';
import ExternalLink from '../../assets/icons/symbols/external-link.svg?react';
import { PUBLIC_INSTALL_COPY } from '../../content/installCopy';
import { useInstallMode } from '../../utils/pwa';
import { useMotion } from '../../hooks/motion/MotionContext';
import { useGoHome } from '../../hooks/useGoHome';
import { memberPortalEnabled, pwaEnabled } from '../../utils/featureFlags';
import { CLUB_EMAIL, CLUB_EMAIL_HREF, CLUB_FACEBOOK_URL } from '../../utils/contact';

// `leading-8` on top of the nav link's own `py-1.5` makes each link 44px tall, the touch
// target size, without a second `py-*` utility fighting the first.
const footerLink = `${navLinkClassesBody} leading-8`;

// `outline` hovers to darkestblue in light mode, about 1.2:1 against the darkblue band. The
// footer is navy in both themes, so it takes the dark-mode swap (white fill, darkestblue ink)
// in both. `!` so it wins over the variant's own hover fill whatever the emit order.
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

function ExternalFooterLink({ href, children }: { href: string; children: ReactNode }) {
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

/**
 * The footer in the new design: one darkest-navy band under an orange rule, the brand and three titled
 * lists, then a strip with the copyright, the legal links and the two settings. See
 * docs/plans/redesign-footer.md. Every link of the old footer is here, behind the same flags.
 */
export default function FooterRedesign() {
  const { goHome, handleHomeLinkClick } = useGoHome();
  const { reduced, toggleReducedMotion } = useMotion();
  const [guideOpen, setGuideOpen] = useState(false);
  const installMode = useInstallMode();
  // The MVP has no app (the `app` flag is off and its worker removes one), so no install button.
  const showInstall = pwaEnabled && installMode !== 'installed';

  return (
    // Darkest navy, no dots, and an orange rule on top: many pages end on a dotted darkblue
    // band (sign-in, Bli medlem, title bands), and a footer in that same fill ran into them.
    // The rule is the edge in every case, including dark mode, where the page itself is
    // darkestblue.
    <footer
      lang="nb"
      className="bg-darkestblue surface-dark border-orange font-body w-full border-t-4 text-white print:hidden"
    >
      <div className="max-w-shell mx-auto grid grid-cols-2 gap-x-6 gap-y-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:py-10">
        <div className="col-span-2 flex items-center gap-2.5 self-start lg:col-span-1">
          {/* Two controls, both home: the dice rolls and navigates (#222 keeps them apart). */}
          <DiceLogo size={40} onClick={goHome} />
          <NavLink
            to="/"
            end
            onClick={handleHomeLinkClick}
            className="font-heading focus-visible:outline-focus-ring text-xl font-extrabold text-white no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Stavanger Brettspillklubb
          </NavLink>
        </div>

        <FooterList id="footer-club-heading" title="Klubben">
          <li>
            <NavLink to="/bli-medlem" className={`${footerLink} font-bold`}>
              Bli medlem nå!
            </NavLink>
          </li>
          <li>
            <NavLink to="/kalender" className={footerLink}>
              Kalender
            </NavLink>
          </li>
          <li>
            <NavLink to="/våre-spill" className={footerLink}>
              Brettspill
            </NavLink>
          </li>
          <li>
            <NavLink to="/om-oss" className={footerLink}>
              Om oss
            </NavLink>
          </li>
          <li>
            <NavLink to="/kontakt-oss" className={footerLink}>
              Kontakt oss
            </NavLink>
          </li>
          {/* Only with the member portal: the MVP root shows no sign-in link. */}
          {memberPortalEnabled && (
            <li>
              <NavLink to="/login" className={footerLink}>
                Logg inn
              </NavLink>
            </li>
          )}
        </FooterList>

        {/* The last two lead to pages «Klubben» already lists, so they are plain `Link`s: only
            the «Klubben» link shows the current page. */}
        <FooterList id="footer-partner-heading" title="Partnere">
          <li>
            <NavLink to="/våre-partnere" className={footerLink}>
              Våre partnere
            </NavLink>
          </li>
          <li>
            <ExternalFooterLink href="https://www.outland.no/">Outland.no</ExternalFooterLink>
          </li>
          <li>
            <Link to="/våre-spill" className={footerLink}>
              Kjøp spill med rabatt
            </Link>
          </li>
          <li>
            <Link to="/kontakt-oss" className={footerLink}>
              Bli støttespiller
            </Link>
          </li>
        </FooterList>

        <div className="col-span-2 lg:col-span-1">
          <FooterList id="footer-contact-heading" title="Kontakt">
            <li>
              <a href={CLUB_EMAIL_HREF} className={footerLink}>
                {CLUB_EMAIL}
              </a>
            </li>
            <li>
              <ExternalFooterLink href={CLUB_FACEBOOK_URL}>Facebook-gruppa vår</ExternalFooterLink>
            </li>
          </FooterList>
        </div>
      </div>

      <div className="border-t border-white/20">
        <div className="max-w-shell mx-auto flex flex-col gap-4 px-4 py-4 sm:px-6 md:flex-row-reverse md:items-center md:justify-between">
          <div className="flex flex-wrap gap-3">
            {/* Settings come first in the DOM, so focus order matches the phone layout; the
                strip reverses on desktop. A setting, not a call to action, so `outline`. Its
                hover is a white fill with darkestblue ink (`onBandHover`). `aria-pressed` carries the state
                to assistive tech; the icon and the resting shadow carry it to the eye. */}
            <Button
              variant="outline"
              size="sm"
              icon={reduced ? 'block' : 'motion'}
              aria-pressed={reduced}
              className={`${onBandHover} ${reduced ? 'shadow-1' : ''}`}
              onClick={toggleReducedMotion}
            >
              Reduser animasjoner
            </Button>
            {showInstall && (
              <Button
                variant="outline"
                size="sm"
                className={onBandHover}
                onClick={() => setGuideOpen(true)}
              >
                {PUBLIC_INSTALL_COPY.button}
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/85">
            <p>&copy; 2026 Stavanger Brettspillklubb</p>
            {memberPortalEnabled && (
              <>
                <NavLink
                  to="/personvern"
                  className={`${linkClassesInherit} inline-block py-3 underline`}
                >
                  Personvern
                </NavLink>
                <NavLink
                  to="/vilkår"
                  className={`${linkClassesInherit} inline-block py-3 underline`}
                >
                  Vilkår
                </NavLink>
              </>
            )}
          </div>
        </div>
      </div>
      {guideOpen && (
        <InstallGuideDialog copy={PUBLIC_INSTALL_COPY} onClose={() => setGuideOpen(false)} />
      )}
    </footer>
  );
}
