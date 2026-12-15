import { useState } from 'react';
import { Button } from '../ui/Buttons';
import { InstallGuideDialog } from '../ui/InstallGuideDialog';
import { Panel } from '../ui/Panel';
import { pwaEnabled } from '../../utils/featureFlags';
import { useInstallMode } from '../../utils/pwa';
import type { InstallCopy } from '../../content/installCopy';

/**
 * «Lagre siden som app»: a short pitch and a button that opens the quick guide. On the member
 * page and in the board portal, where an installed app helps most. Renders nothing once the
 * site already runs as an app, and in a build without the app (the `app` flag).
 */
export function InstallAppCard({ copy }: { copy: InstallCopy }) {
  return pwaEnabled ? <InstallAppCardInner copy={copy} /> : null;
}

function InstallAppCardInner({ copy }: { copy: InstallCopy }) {
  const [open, setOpen] = useState(false);
  const mode = useInstallMode();
  if (mode === 'installed') return null;
  return (
    <>
      <Panel title={copy.title}>
        <p>{copy.blurb}</p>
        <div className="flex">
          <Button size="sm" onClick={() => setOpen(true)}>
            {copy.button}
          </Button>
        </div>
      </Panel>
      {open && <InstallGuideDialog copy={copy} onClose={() => setOpen(false)} />}
    </>
  );
}

InstallAppCard.displayName = 'InstallAppCard';
