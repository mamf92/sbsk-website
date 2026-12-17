import { BadgeMedal } from './BadgeMedal';

/**
 * A badge medal with its name under it, as one button: the board's «Gi et merke» picker
 * (docs/plans/redesign-board-portal.md, decision 4). The medal is decorative; the name is the
 * button's name. Underline on hover only under a real pointer, like a text link.
 */
export function MedalButton({
  art,
  name,
  onClick,
}: {
  art?: string;
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-body focus-visible:outline-focus-ring flex min-h-11 w-full cursor-pointer flex-col items-center gap-1.5 text-center text-xs font-bold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <BadgeMedal art={art} name={name} earned size="sm" />
      <span>{name}</span>
    </button>
  );
}

MedalButton.displayName = 'MedalButton';
