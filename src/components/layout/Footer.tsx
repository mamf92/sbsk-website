import { NavLink } from 'react-router-dom';
import { SocialIcon } from 'react-social-icons';
import { DiceLogo } from '../ui/DiceLogo';
import { Link, navLinkClassesBody } from '../ui/Link';
import { useState } from 'react';
import { Button } from '../ui/Buttons';
import { InstallGuideDialog } from '../ui/InstallGuideDialog';
import { PUBLIC_INSTALL_COPY } from '../../content/installCopy';
import { useInstallMode } from '../../utils/pwa';
import { useMotion } from '../../hooks/motion/MotionContext';
import { useGoHome } from '../../hooks/useGoHome';
import { memberPortalEnabled } from '../../utils/featureFlags';
import { CLUB_EMAIL, CLUB_EMAIL_HREF } from '../../utils/contact';

export default function Footer() {
  const { goHome, handleHomeLinkClick } = useGoHome();
  const { reduced, toggleReducedMotion } = useMotion();
  const [guideOpen, setGuideOpen] = useState(false);
  const installMode = useInstallMode();

  return (
    <footer
      lang="nb"
      className="bg-darkblue surface-dark font-body max-xs:p-4 flex w-full flex-col p-8 text-white print:hidden"
    >
      <div className="bg-darkestblue max-xs:px-4 flex justify-center px-6 py-16">
        <div className="max-w-shell flex w-full flex-col gap-6">
          <div className="flex flex-col gap-8 md:flex-row md:flex-wrap lg:flex-nowrap lg:gap-10">
            <div className="flex flex-1 flex-col justify-between gap-6 md:min-w-full md:items-center md:gap-2 lg:min-w-auto lg:items-start lg:justify-around">
              <div className="flex items-center justify-start gap-4">
                {/* The dice used to be a <button> wrapped in a <NavLink>, which is invalid
                    nesting and put two interactive targets on the exact same 48px box — the
                    reason Lighthouse failed target-size (WCAG 2.5.8) here (#222). One control
                    now, navigating on click the way the header's dice already does.

                    The wordmark beside it is its own link rather than part of that control, so
                    the two targets stay separate and #222 does not come back — but it is a
                    link now, because it was plain text while the header's "SBSK" next to the
                    same dice was clickable (#253). */}
                <div className="flex max-w-12.25 min-w-12.25">
                  <DiceLogo size={48} onClick={goHome} />
                </div>
                <div>
                  <NavLink
                    to="/"
                    end
                    onClick={handleHomeLinkClick}
                    className="font-heading text-h2 focus-visible:outline-focus-ring font-bold text-white no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    Stavanger Brettspillklubb
                  </NavLink>
                </div>
              </div>
              <div>
                <p>Kontakt oss:</p>
                <Link href={CLUB_EMAIL_HREF} variant="inherit" className="underline">
                  {CLUB_EMAIL}
                </Link>
              </div>
            </div>
            <div className="flex flex-1 flex-row">
              <nav
                aria-labelledby="footer-member-nav-heading"
                className="flex flex-1 flex-col items-start gap-4"
              >
                <h2 id="footer-member-nav-heading" className="text-base">
                  <NavLink to="/bli-medlem" className={`${navLinkClassesBody} font-bold`}>
                    Bli medlem nå!
                  </NavLink>
                </h2>
                <NavLink to="/kalender" className={navLinkClassesBody}>
                  Kalender
                </NavLink>
                <NavLink to="/våre-spill" className={navLinkClassesBody}>
                  Brettspill
                </NavLink>
                <NavLink to="/om-oss" className={navLinkClassesBody}>
                  Om oss
                </NavLink>
                <NavLink to="/kontakt-oss" className={navLinkClassesBody}>
                  Kontakt oss
                </NavLink>
                {/* Only with the member portal: the board-only portal answers by URL, unlinked. */}
                {memberPortalEnabled && (
                  <NavLink to="/login" className={navLinkClassesBody}>
                    Logg inn
                  </NavLink>
                )}
                {memberPortalEnabled && (
                  <>
                    <NavLink to="/personvern" className={navLinkClassesBody}>
                      Personvern
                    </NavLink>
                    <NavLink to="/vilkår" className={navLinkClassesBody}>
                      Vilkår
                    </NavLink>
                  </>
                )}
              </nav>
              <nav
                aria-labelledby="footer-partner-nav-heading"
                className="flex flex-1 flex-col items-start gap-4"
              >
                <h2 id="footer-partner-nav-heading" className="text-base">
                  <NavLink to="/våre-partnere" className={`${navLinkClassesBody} font-bold`}>
                    Våre partnere
                  </NavLink>
                </h2>
                <Link
                  href="https://www.outland.no/"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="inherit"
                  className="underline"
                >
                  Outland.no
                </Link>
                <NavLink to="/våre-spill" className={navLinkClassesBody}>
                  Kjøp spill med rabatt
                </NavLink>
                <NavLink to="/kontakt-oss" className={navLinkClassesBody}>
                  Bli støttespiller
                </NavLink>
              </nav>
            </div>
            <div className="flex flex-1 flex-col flex-nowrap items-start gap-2">
              <p className="font-bold">Følg oss: </p>
              <SocialIcon
                url="https://www.facebook.com/groups/1699569943629396"
                bgColor="#fff"
                fgColor="#002f5f"
                style={{ height: '1.5rem', width: '1.5rem' }}
              />
            </div>
          </div>
          {/* The motion preference lives here rather than beside the theme toggle in the
              header for two reasons. The header's right cluster already carries three controls
              at 320px, and — the deciding one — a control there has room only for an icon, and
              motion has no icon anyone would read without a label. A footer control can say
              what it does, so its visible label and its accessible name are simply the same
              string.

              `secondary` rather than `toggle`: the footer's inner panel is `darkestblue` in
              both themes, and `toggle`'s own fill is `darkestblue` in light mode — the button
              vanished into the panel and read as a line of text. `outline` has the mirror
              problem here, since its hover fill is the panel's colour too. `darkorange` on
              `darkestblue` is a fill this surface can actually carry, at the 4.99:1 the
              foreground table already records.

              `aria-pressed` rather than a checkbox: this is a control that stays down. Nothing
              in `buttonClasses` styles that attribute, though — only `lift-chip` reads it — so
              the pressed state needs a visible treatment of its own or it exists for assistive
              tech and for nobody else, on the one control whose whole job is to show a setting.
              It borrows `lift-chip`'s idea rather than inventing one: a control that is already
              down rests on `--shadow-1` instead of flat. The footer is `surface-dark`, so that
              shadow is white on `darkestblue` in both themes. The icon carries the same state a
              second way; the label never changes, since a control that renames itself reads as
              a different control.

              It is only ever a *preference* — the site already follows `prefers-reduced-motion`
              on its own, so this is for visitors whose OS is not set, and for anyone who wants
              the opposite of what it says. */}
          <div className="flex flex-col items-center gap-4 border-t pt-6">
            <Button
              variant="secondary"
              size="sm"
              icon={reduced ? 'block' : 'motion'}
              aria-pressed={reduced}
              className={reduced ? 'shadow-1' : ''}
              onClick={toggleReducedMotion}
            >
              Reduser animasjoner
            </Button>
            {/* The guide is the same one the member page and the board portal open. Hidden once
                the site already runs as an app. */}
            {installMode !== 'installed' && (
              <Button variant="secondary" size="sm" onClick={() => setGuideOpen(true)}>
                {PUBLIC_INSTALL_COPY.button}
              </Button>
            )}
            {guideOpen && (
              <InstallGuideDialog copy={PUBLIC_INSTALL_COPY} onClose={() => setGuideOpen(false)} />
            )}
            <p className="text-center text-sm">
              &copy; 2026 Stavanger Brettspillklubb. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
