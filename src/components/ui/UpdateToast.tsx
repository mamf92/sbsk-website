import { Alert } from './Alert';
import { Button } from './Buttons';

/**
 * «Ny versjon er klar»: a new version of the site has been downloaded and waits for the visitor
 * to take it. Fixed to the bottom so it never pushes the page around, and an `Alert` so it reads
 * like every other message on the site. The visitor chooses when to reload, so a half-filled
 * form is never lost to a silent update.
 */
export function UpdateToast({ onUpdate }: { onUpdate: () => void }) {
  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <Alert tone="info" className="shadow-2 max-w-form">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>Ny versjon av nettsiden er klar.</span>
          <Button size="sm" onClick={onUpdate}>
            Oppdater
          </Button>
        </span>
      </Alert>
    </div>
  );
}

UpdateToast.displayName = 'UpdateToast';
