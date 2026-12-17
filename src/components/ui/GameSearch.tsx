import { useId, useMemo, useRef, useState } from 'react';
import SearchIcon from '../../assets/icons/symbols/search.svg?react';
import { fieldSurface } from './fieldClasses';
import { filterGames, type GameOption } from '../../utils/gameSearch';

export interface GameSearchLabels {
  /** The field's accessible name. */
  label: string;
  placeholder: string;
  /** «1–4 spillere · 30–45 min». */
  details: (game: GameOption) => string;
  /** «Står på bordet · 2 sitter». */
  onFloor: (seated: number) => string;
  /** «Sett opp bord». */
  newTable: string;
  /** «Sett deg». */
  sit: string;
  /** «Ingen spill i lista heter det». */
  noMatch: string;
  /** «Bare spill fra klubbens Brettspill-liste kan velges.» */
  hint: string;
}

/**
 * Spillbordet's «Foreslå et spill å spille …»: a combobox over the club's Brettspill list. Typing
 * filters it live; each row shows the box picture, the name with the typed letters underlined,
 * and either the game's player count or that it is already on the floor. Picking a row calls
 * `onPick` and clears the field. Arrow keys move, Enter picks, Escape closes.
 */
export function GameSearch({
  games,
  seatedByGame,
  onPick,
  labels,
  disabled = false,
}: {
  games: GameOption[];
  /** How many sit at each game already on the floor, by game `_id`. */
  seatedByGame: Record<string, number>;
  onPick: (game: GameOption) => void;
  labels: GameSearchLabels;
  disabled?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const hintId = `${id}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const hits = useMemo(() => filterGames(games, query), [games, query]);
  const expanded = open && query.trim().length > 0;

  function pick(game: GameOption) {
    onPick(game);
    setQuery('');
    setOpen(false);
    setActive(0);
    inputRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((i) => (hits.length ? (i + 1) % hits.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (hits.length ? (i - 1 + hits.length) % hits.length : 0));
    } else if (event.key === 'Enter' && expanded && hits[active]) {
      event.preventDefault();
      pick(hits[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="max-w-form relative z-10 w-full">
      <label htmlFor={`${id}-input`} className="sr-only">
        {labels.label}
      </label>
      <div className="dark:bg-darkblue flex h-14 items-center gap-3 border-2 border-current bg-white px-4 shadow-[var(--shadow-accent-2)]">
        <SearchIcon aria-hidden="true" className="h-5 w-5 flex-none" />
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-describedby={hintId}
          aria-activedescendant={expanded && hits[active] ? `${id}-opt-${active}` : undefined}
          placeholder={labels.placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={`${fieldSurface} dark:bg-darkblue h-full min-w-0 flex-1 bg-transparent text-lg dark:text-white dark:placeholder:text-white/70`}
        />
      </div>
      <p id={hintId} className="sr-only">
        {labels.hint}
      </p>
      <ul
        id={listId}
        role="listbox"
        aria-label={labels.label}
        hidden={!expanded}
        className="dark:bg-darkblue absolute inset-x-0 top-16 border-2 border-current bg-white py-1.5 shadow-[var(--shadow-2)]"
      >
        {hits.map((game, index) => {
          const seated = seatedByGame[game._id];
          const onFloor = seated !== undefined;
          return (
            <li
              key={game._id}
              id={`${id}-opt-${index}`}
              role="option"
              aria-selected={index === active}
              // mousedown, not click: the input's blur would close the list first.
              onMouseDown={(event) => {
                event.preventDefault();
                pick(game);
              }}
              onMouseEnter={() => setActive(index)}
              className={`flex cursor-pointer items-center gap-3.5 px-3.5 py-2 ${
                index === active ? 'bg-cream text-darkestblue' : ''
              }`}
            >
              {game.image ? (
                <img
                  src={game.image}
                  alt=""
                  className="h-12 w-12 flex-none border border-black/20 object-cover"
                />
              ) : (
                <span aria-hidden="true" className="h-12 w-12 flex-none bg-gray-100" />
              )}
              <span className="flex min-w-0 flex-col">
                <span className="font-heading truncate font-bold">
                  <Highlight text={game.title} query={query} />
                </span>
                <span className="text-sm opacity-80">
                  {onFloor ? labels.onFloor(seated) : labels.details(game)}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`font-heading ml-auto hidden text-sm font-bold whitespace-nowrap sm:inline ${
                  onFloor ? 'text-success' : ''
                } ${index === active ? '' : 'dark:text-white'}`}
              >
                {onFloor ? labels.sit : labels.newTable}
              </span>
            </li>
          );
        })}
        {hits.length === 0 && (
          <li role="presentation" className="px-3.5 py-2 text-sm">
            {labels.noMatch}
          </li>
        )}
        <li
          role="presentation"
          className="mt-1 border-t border-current/20 px-3.5 pt-2 pb-1 text-xs"
        >
          {labels.hint}
        </li>
      </ul>
    </div>
  );
}

/** The typed letters, underlined in orange where they match the start of a word. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLocaleLowerCase('nb');
  const lower = text.toLocaleLowerCase('nb');
  const at = q
    ? [0, ...[...lower.matchAll(/\s+/g)].map((m) => m.index! + m[0].length)].find((i) =>
        lower.startsWith(q, i),
      )
    : undefined;
  if (at === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="decoration-orange underline decoration-[3px] underline-offset-2">
        {text.slice(at, at + q.length)}
      </span>
      {text.slice(at + q.length)}
    </>
  );
}
