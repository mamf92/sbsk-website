import * as React from 'react';
import { motionIsReduced } from '../../utils/motion';
import { PIPS } from '../../utils/dieFace';
import { setDieFavicon } from '../../utils/favicon';

export interface DiceLogoHandle {
  roll: () => void;
}

type DiceLogoProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  size?: number;
  initialFace?: 1 | 2 | 3 | 4 | 5 | 6;
  onRoll?: (face: number) => void;
};

const STORAGE_KEY = 'sbsk-dice-face';
const ROLL_DURATION = 900;
const FACE_SWAP_INTERVAL = 70;

function getStoredFace(): number {
  try {
    const s = Number(localStorage.getItem(STORAGE_KEY));
    return s >= 1 && s <= 6 ? s : 6;
  } catch {
    return 6;
  }
}

export const DiceLogo = React.forwardRef<DiceLogoHandle, DiceLogoProps>(
  ({ className = '', size = 40, initialFace, onRoll, onClick, ...props }, ref) => {
    const [face, setFace] = React.useState<number>(() => {
      if (initialFace && initialFace >= 1 && initialFace <= 6) return initialFace;
      return getStoredFace();
    });
    const [rolling, setRolling] = React.useState(false);
    const timers = React.useRef<number[]>([]);
    const roll = React.useCallback(() => {
      // Read at roll time, not render time — the same shape as the `matchMedia` ref this
      // replaced, but reading the shared preference so the footer toggle reaches the die too.
      // A hook would be wrong here: see `motionIsReduced`.
      if (rolling || motionIsReduced()) return;
      setRolling(true);
      const iv = window.setInterval(
        () => setFace(1 + Math.floor(Math.random() * 6)),
        FACE_SWAP_INTERVAL,
      );
      const t = window.setTimeout(() => {
        clearInterval(iv);
        const final = 1 + Math.floor(Math.random() * 6);
        setFace(final);
        // Easter egg: the tab icon follows the die.
        setDieFavicon(final);
        try {
          if (!initialFace) localStorage.setItem(STORAGE_KEY, String(final));
        } catch {
          /* storage unavailable */
        }
        setRolling(false);
        onRoll?.(final);
      }, ROLL_DURATION);
      timers.current = [iv, t];
    }, [rolling, initialFace, onRoll]);

    const handleClick = React.useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        roll();
        onClick?.(e);
      },
      [roll, onClick],
    );

    React.useEffect(
      () => () =>
        timers.current.forEach((t) => {
          clearTimeout(t);
          clearInterval(t);
        }),
      [],
    );

    React.useImperativeHandle(ref, () => ({ roll }), [roll]);

    return (
      <button
        type="button"
        className={['sbsk-dice', rolling ? 'rolling' : '', className].filter(Boolean).join(' ')}
        onClick={handleClick}
        aria-label={`Terning viser ${face}. Klikk for å kaste.`}
        title="Kast terningen!"
        {...props}
      >
        <svg viewBox="0 0 180 180" style={{ height: size, width: size }} aria-hidden="true">
          <rect x="4" y="4" width="172" height="172" rx="30" fill="var(--color-orange)" />
          {PIPS[face].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="16" fill="#fff" />
          ))}
        </svg>
      </button>
    );
  },
);

DiceLogo.displayName = 'DiceLogo';
