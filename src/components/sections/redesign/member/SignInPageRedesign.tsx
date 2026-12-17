import { Link, useNavigate } from 'react-router-dom';
import Check from '../../../../assets/icons/symbols/check.svg?react';
import { AuthSheet } from '../../../ui/AuthSheet';
import { MembershipCardFace } from '../../../ui/MembershipCardFace';
import { linkClassesInherit } from '../../../ui/Link';
import { LoginForm } from '../../LoginSection';
import { OnboardingForm } from '../../RegisterSection';
import CodeSignInForm from '../../CodeSignInForm';
import { destinationAfterSignIn } from '../../../../hooks/useAuthActions';
import { useTranslatedContent } from '../../../../hooks/locale/useLocale';
import { useMemberT } from '../../../../i18n';
import type { Profile } from '../../../../supabase/queryHelpers/getProfile';
import { currentSeason } from '../../../../utils/membership';
import { memberPortalEnabled } from '../../../../utils/featureFlags';

type SignInPageProps =
  | { kind: 'login'; reason?: string; next?: string }
  | { kind: 'register'; profile: Profile | null; next: string | null };

/**
 * `/login` and `/lag-medlemsprofil` in the new design (docs/plans/redesign-member-portal.md,
 * decision 10): paper on a band, like Bli medlem and Kontakt oss. What Min side gives a member
 * and the card picture on the band, the form on a cream sheet. The forms are today's.
 */
export function SignInPageRedesign(props: SignInPageProps) {
  const { t } = useMemberT();
  useTranslatedContent();
  const navigate = useNavigate();
  const season = currentSeason();
  const isLogin = props.kind === 'login';
  const onboarding = props.kind === 'register' && props.profile !== null;
  // The board-only build (portal routes without member sign-up) has no code sign-in to offer.
  const perks = memberPortalEnabled
    ? [
        t('signin.perks.events'),
        t('signin.perks.card'),
        t('signin.perks.badges'),
        t('signin.perks.discount'),
      ]
    : [];

  return (
    <AuthSheet
      eyebrow={t('signin.eyebrow')}
      title={isLogin ? t('signin.loginTitle') : t('signin.registerTitle')}
      intro={
        <p>
          {isLogin
            ? memberPortalEnabled
              ? t('login.intro')
              : t('signin.boardIntro')
            : onboarding
              ? t('register.almost')
              : t('register.intro')}
        </p>
      }
      sheetTitle={
        isLogin
          ? t('signin.sheetLogin')
          : onboarding
            ? t('signin.sheetOnboarding')
            : t('signin.sheetRegister')
      }
      aside={
        <>
          {perks.length > 0 && (
            <ul className="flex flex-col gap-2.5">
              {perks.map((perk) => (
                <li key={perk} className="font-body flex items-center gap-3">
                  <span className="bg-orange text-darkestblue flex size-6 flex-none items-center justify-center">
                    <Check aria-hidden="true" className="h-4 w-4 fill-current" />
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
          )}
          <div className="pt-4 pl-2 max-lg:hidden">
            <MembershipCardFace
              name=""
              season={season}
              heading={t('card.heading', { season })}
              placeholder={t('signin.cardPlaceholder')}
            />
          </div>
        </>
      }
    >
      {props.kind === 'login' ? (
        <LoginForm reason={props.reason} next={props.next} />
      ) : props.profile ? (
        <OnboardingForm profile={props.profile} next={props.next} />
      ) : (
        <CodeSignInForm
          onSignedIn={(result) => navigate(destinationAfterSignIn(result, props.next))}
        />
      )}
      {!onboarding && memberPortalEnabled && (
        <div className="font-body flex flex-col gap-1 border-t border-black pt-4 text-sm">
          {isLogin ? (
            <>
              <Link to="/lag-medlemsprofil" className={`${linkClassesInherit} underline`}>
                {t('signin.firstTime')}
              </Link>
              <Link to="/bli-medlem" className={`${linkClassesInherit} underline`}>
                {t('signin.notMember')}
              </Link>
            </>
          ) : (
            <Link to="/login" className={`${linkClassesInherit} underline`}>
              {t('register.haveProfile')}
            </Link>
          )}
        </div>
      )}
    </AuthSheet>
  );
}
