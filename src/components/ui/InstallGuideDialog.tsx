import { Button } from './Buttons';
import { Dialog } from './Dialog';
import { isIos, promptInstall, useInstallMode } from '../../utils/pwa';
import type { InstallCopy } from '../../content/installCopy';

/**
 * The quick guide for saving the site to the home screen: one list for Android and one for
 * iPhone, the visitor's own phone first. Where the browser has its own install dialog
 * (Chrome on Android and desktop), «Installer nå» opens it, so the steps are only the fallback.
 */
export function InstallGuideDialog({ copy, onClose }: { copy: InstallCopy; onClose: () => void }) {
  const mode = useInstallMode();
  const android = <GuideList key="android" title={copy.androidTitle} steps={copy.androidSteps} />;
  const ios = (
    <GuideList key="ios" title={copy.iosTitle} steps={copy.iosSteps} note={copy.iosNote} />
  );
  return (
    <Dialog title={copy.guideTitle} onClose={onClose}>
      <div className="flex flex-col gap-6">
        {mode === 'prompt' && (
          <Button
            onClick={() => {
              void promptInstall();
              onClose();
            }}
          >
            {copy.installNow}
          </Button>
        )}
        {isIos() ? [ios, android] : [android, ios]}
        <div className="flex sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            {copy.close}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function GuideList({ title, steps, note }: { title: string; steps: string[]; note?: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-heading text-h4 font-bold">{title}</h3>
      <ol className="list-decimal space-y-1 pl-5">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {note && <p className="text-sm">{note}</p>}
    </section>
  );
}

InstallGuideDialog.displayName = 'InstallGuideDialog';
