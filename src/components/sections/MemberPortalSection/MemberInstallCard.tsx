import { InstallAppCard } from '../InstallAppCard';
import { useMemberT } from '../../../i18n';
import { installAppEnabled, memberPushEnabled } from '../../../utils/featureFlags';
import type { InstallCopy } from '../../../content/installCopy';

/** `InstallAppCard` with the member page's translated copy. Hidden with `installApp` off. */
export function MemberInstallCard() {
  return installAppEnabled ? <MemberInstallCardInner /> : null;
}

function MemberInstallCardInner() {
  const { t } = useMemberT();
  const copy: InstallCopy = {
    title: t('install.title'),
    blurb: t(memberPushEnabled ? 'install.blurbPush' : 'install.blurb'),
    button: t('install.button'),
    guideTitle: t('install.guideTitle'),
    installNow: t('install.installNow'),
    close: t('install.close'),
    androidTitle: t('install.androidTitle'),
    androidSteps: [1, 2, 3, 4].map((n) => t(`install.android${n}` as 'install.android1')),
    iosTitle: t('install.iosTitle'),
    iosSteps: [1, 2, 3, 4, 5].map((n) => t(`install.ios${n}` as 'install.ios1')),
    iosNote: t('install.iosNote'),
  };
  return <InstallAppCard copy={copy} />;
}
