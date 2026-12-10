import { Button } from './Buttons';
import Meeple from '../../assets/icons/symbols/meeple.svg?react';

export interface GameTableSeat {
  key: string;
  /** Shown to screen readers and as the tooltip. «Et medlem» for a hidden member. */
  name: string;
  /** Initials or «?». */
  initials: string;
  photo?: string;
  me: boolean;
}

export type GameTableTone = 'waiting' | 'ready' | 'over' | 'open';

/** Around the table, clockwise from the top left corner, in percent of the seat ring. */
const SEAT_SPOTS: Array<[number, number]> = [
  [10, 10],
  [90, 10],
  [90, 90],
  [10, 90],
  [50, 0],
  [100, 50],
  [50, 100],
  [0, 50],
];

const TONES: Record<GameTableTone, string> = {
  waiting: 'bg-white/15 text-white',
  ready: 'bg-success-soft text-success',
  over: 'bg-yellow text-darkestblue',
  open: 'bg-orange text-darkestblue',
};

/**
 * One table on Spillbordet's floor: the game's box picture is the table, and the members who
 * sit at it are placed around it (square, like the box art and every avatar in the system).
 * Eight seats show; more collapse into «+n». Sits on the navy floor, so it writes in white.
 *
 * `open` is «Åpen for alt»: an orange table with a meeple.
 */
export function GameTable({
  title,
  open = false,
  image,
  seats,
  status,
  tone,
  seated,
  busy = false,
  actionLabel,
  actionText,
  onToggle,
}: {
  title: string;
  open?: boolean;
  image?: string;
  seats: GameTableSeat[];
  status: string;
  tone: GameTableTone;
  seated: boolean;
  busy?: boolean;
  /** «Sett deg ved Catan. 2 sitter, mangler 1.» */
  actionLabel: string;
  /** «Sett deg» / «Reis deg». */
  actionText: string;
  onToggle: () => void;
}) {
  const shown = seats.length > SEAT_SPOTS.length ? seats.slice(0, SEAT_SPOTS.length - 1) : seats;
  const more = seats.length - shown.length;

  return (
    <li className="flex flex-col items-center text-center text-white">
      <div className="relative h-40 w-40 sm:h-48 sm:w-48">
        <div className="absolute inset-6 border-4 border-white bg-white shadow-[6px_6px_0_var(--color-darkestblue)] sm:inset-7">
          {open ? (
            <div className="bg-orange text-darkestblue font-heading flex h-full w-full flex-col items-center justify-center gap-1 text-base leading-tight font-extrabold">
              <Meeple aria-hidden="true" className="h-10 w-10" />
              <span aria-hidden="true">{title}</span>
            </div>
          ) : image ? (
            <img src={image} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gray-100" />
          )}
        </div>
        <ul aria-label={title} className="contents">
          {shown.map((seat, index) => {
            const [x, y] = SEAT_SPOTS[index];
            return (
              <li
                key={seat.key}
                title={seat.name}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`font-heading text-darkestblue absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden border-2 text-xs font-bold sm:h-10 sm:w-10 ${
                  seat.me
                    ? 'border-orange outline-orange bg-white outline outline-2'
                    : 'border-darkblue bg-gray-100'
                }`}
              >
                <span className="sr-only">{seat.name}</span>
                {seat.photo ? (
                  <img src={seat.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span aria-hidden="true">{seat.initials}</span>
                )}
              </li>
            );
          })}
          {more > 0 && (
            <li
              style={{ left: `${SEAT_SPOTS[7][0]}%`, top: `${SEAT_SPOTS[7][1]}%` }}
              className="bg-darkestblue font-heading absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center border-2 border-white text-xs font-bold sm:h-10 sm:w-10"
            >
              +{more}
            </li>
          )}
        </ul>
      </div>
      <h3 className="font-heading mt-1 text-base font-bold sm:text-lg">{title}</h3>
      <span className={`font-heading mt-1.5 px-2 py-1 text-xs font-bold ${TONES[tone]}`}>
        {status}
      </span>
      <Button
        variant={seated ? 'outline' : 'primary'}
        size="sm"
        loading={busy}
        aria-label={actionLabel}
        aria-pressed={seated}
        onClick={onToggle}
        className="mt-2.5"
      >
        {actionText}
      </Button>
    </li>
  );
}
