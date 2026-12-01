import { Button } from '../ui/Buttons';
import { Dialog } from '../ui/Dialog';
import type { BuyInfo } from '../ui/GameCard';
import { openExternal } from '../../utils/safeUrl';

/** A member pressed «Kjøp»: the code is copied, and this says so before leaving for the shop. */
export function BuyConfirmDialog({ info, onClose }: { info: BuyInfo | null; onClose: () => void }) {
  if (!info) return null;

  return (
    <Dialog title="Rabattkode kopiert" onClose={onClose}>
      <p className="text-white">
        Koden <b className="font-heading">{info.discountCode}</b> er kopiert. Bruk den i kassen hos{' '}
        {info.sponsor} for å få rabatten på {info.title}.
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
