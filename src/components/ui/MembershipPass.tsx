import type { ReactNode } from 'react';
import Meeple from '../../assets/icons/symbols/meeple.svg?react';

/**
 * The membership card to show at the door: the same navy, dotted card as `MembershipCardFace`,
 * but straight (a tilted QR code scans worse) and with the code on a white square. `status` is a
 * short line under the name («Betalt for 2026»), coloured by `paid`; `qr` is the code itself
 * (`QrCode`, which names itself), and `token` the same code as text for a manual check-in.
 */
export function MembershipPass({
  name,
  heading,
  status,
  paid,
  qr,
  token,
  club = 'Stavanger Brettspillklubb',
}: {
  name: string;
  /** «Medlemskort 2026». */
  heading: string;
  status: string;
  /** Null when unknown: the status line is then neutral. */
  paid: boolean | null;
  qr: ReactNode;
  token: string;
  club?: string;
}) {
  return (
    <div className="bg-darkestblue dot-pattern shadow-accent-4 surface-dark max-w-aside w-full border-2 border-white p-5 text-white">
      <div className="flex items-start justify-between gap-3">
        <span className="font-heading text-xs font-bold tracking-[0.18em] uppercase">
          {heading}
        </span>
        <Meeple aria-hidden="true" className="text-orange h-8 w-8 flex-none fill-current" />
      </div>
      <p className="font-heading text-h2 mt-3 font-bold break-words">{name}</p>
      <p
        className={`font-heading mt-1 inline-flex px-2 py-0.5 text-xs font-bold tracking-[0.14em] uppercase ${
          paid === true
            ? 'bg-success text-white'
            : paid === false
              ? 'bg-orange text-darkestblue'
              : 'bg-white/15 text-white'
        }`}
      >
        {status}
      </p>
      <div className="mt-5 bg-white p-3">{qr}</div>
      <p className="mt-3 text-center font-mono text-xs text-white/80">{token}</p>
      <p className="font-body mt-4 text-sm text-white/70">{club}</p>
    </div>
  );
}

MembershipPass.displayName = 'MembershipPass';
