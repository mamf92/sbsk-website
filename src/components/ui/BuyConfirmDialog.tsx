import { Button } from './Buttons';
import { Dialog } from './Dialog';
import type { BuyInfo } from './GameCard';
import { openExternal } from '../../utils/safeUrl';

/** A member pressed «Kjøp»: shows the code (copied when the browser allowed it) before leaving for the shop. */
export function BuyConfirmDialog({
  info,
  copied = true,
  onClose,
}: {
  info: BuyInfo | null;
  /** False when the browser refused the clipboard: the dialog then asks the member to use the code. */
  copied?: boolean;
  onClose: () => void;
}) {
  if (!info) return null;

  return (
    <Dialog title={copied ? 'Rabattkode kopiert' : 'Rabattkode'} onClose={onClose}>
      <p className="text-white">
        {copied ? 'Koden' : 'Bruk koden'} <b className="font-heading">{info.discountCode}</b>
        {copied ? ' er kopiert. Bruk den' : ''} i kassen hos {info.sponsor} for å få rabatten på{' '}
        {info.title}.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="lg"
          icon="right"
          onClick={() => {
            openExternal(info.buyUrl);
            onClose();
          }}
        >
          Fortsett til {info.sponsor}
        </Button>
        <Button variant="tertiary" size="lg" onClick={onClose}>
          Lukk
        </Button>
      </div>
    </Dialog>
  );
}
