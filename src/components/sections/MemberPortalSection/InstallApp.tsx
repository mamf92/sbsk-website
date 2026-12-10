import { Button } from '../../ui/Buttons';
import { useMemberT } from '../../../i18n';
import { promptInstall, useInstallMode } from '../../../utils/pwa';

/**
 * Add the site to the home screen. Where the browser has an install dialog this is a button;
 * on iPhone and iPad there is no such dialog, so it is the three steps Safari needs. Renders
 * nothing when the app is already installed or the browser cannot install it, so no empty
 * panel is ever shown. Lives on the member settings page only, never on the public site.
 */
export function InstallApp() {
  const { t } = useMemberT();
  const mode = useInstallMode();

  if (mode === 'prompt') {
    return (
      <>
        <p>{t('settings.app.intro')}</p>
        <Button size="sm" onClick={() => void promptInstall()}>
          {t('settings.app.button')}
        </Button>
      </>
    );
  }
  if (mode === 'ios') {
    return (
      <>
        <p>{t('settings.app.intro')}</p>
        <ol className="list-decimal pl-5">
          <li>{t('settings.app.ios1')}</li>
          <li>{t('settings.app.ios2')}</li>
          <li>{t('settings.app.ios3')}</li>
        </ol>
      </>
    );
  }
  return null;
}
