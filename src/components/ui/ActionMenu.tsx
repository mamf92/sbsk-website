import * as React from 'react';
import { Button } from './Buttons';
import type { ButtonSize } from './buttonClasses';

export type ActionMenuItem = {
  key: string;
  label: string;
  onSelect: () => void;
  /** A step that takes something away (deactivate): drawn after a separator, in the error ink. */
  danger?: boolean;
};

type ActionMenuProps = {
  /** The trigger's visible text, e.g. «Mer». */
  label: string;
  /**
   * Which row the menu acts on, e.g. «for Kari Berg». The accessible name is the visible label
   * plus this («Mer for Kari Berg»), so a voice command that says «Mer» still matches.
   */
  context: string;
  items: readonly ActionMenuItem[];
  /** The row's button size, so the trigger lines up with the buttons beside it. */
  size?: ButtonSize;
  className?: string;
};

// Every row is a 44 px touch target. The hover tint is gated to real pointers in
// src/index.css, so a phone never keeps a stuck highlight; focus-visible carries the keyboard.
const item =
  'flex h-control-md w-full cursor-pointer items-center px-4 text-left font-body text-sm ' +
  'font-bold whitespace-nowrap transition-colors duration-(--duration-fast) ease-standard ' +
  'hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline focus-visible:outline-2 ' +
  'focus-visible:-outline-offset-2 focus-visible:outline-focus-ring ' +
  'dark:hover:bg-white/10 dark:focus-visible:bg-white/10';

/**
 * The quiet actions of a row behind one «Mer» button: a list row shows its one main action as a
 * button and keeps the rest here, so a long list does not repeat four buttons on every line
 * (the board's member list). A `role="menu"` like `ProfileMenu`: arrow keys, Home and End walk
 * the rows, Escape returns to the trigger, Tab or an outside press closes it.
 */
export function ActionMenu({
  label,
  context,
  items,
  size = 'sm',
  className = '',
}: ActionMenuProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const menuId = React.useId();
  const name = `${label} ${context}`;

  const rows = () =>
    Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  function close(focusTrigger = false) {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }

  React.useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  function focusRow(index: number) {
    const list = rows();
    if (list.length === 0) return;
    list[(index + list.length) % list.length].focus();
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      close(true);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusRow(event.key === 'ArrowDown' ? 0 : -1));
    }
  }

  function handlePanelKeyDown(event: React.KeyboardEvent) {
    const current = rows().indexOf(document.activeElement as HTMLElement);
    const moves: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      Home: 0,
      End: -1,
    };
    if (event.key in moves) {
      event.preventDefault();
      focusRow(moves[event.key]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    }
  }

  const firstDanger = items.findIndex((i) => i.danger);

  return (
    <div
      ref={containerRef}
      className={['relative', className].join(' ')}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (open && next && !containerRef.current?.contains(next)) setOpen(false);
      }}
    >
      <Button
        ref={triggerRef}
        variant="outline"
        size={size}
        icon="expand"
        aria-label={name}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(event) => {
          const next = !open;
          setOpen(next);
          // A keyboard press (Enter, Space) lands on the first row, like ProfileMenu.
          if (next && event.detail === 0) requestAnimationFrame(() => focusRow(0));
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        {label}
      </Button>
      {open && (
        <div
          ref={panelRef}
          id={menuId}
          role="menu"
          aria-label={name}
          onKeyDown={handlePanelKeyDown}
          className="border-darkestblue shadow-2 text-darkestblue dark:bg-darkestblue absolute top-full right-0 z-30 mt-1 min-w-44 border bg-white py-1 dark:border-white dark:text-white"
        >
          {items.map((entry, index) => (
            <React.Fragment key={entry.key}>
              {index === firstDanger && index > 0 && (
                <div
                  role="separator"
                  className="border-darkestblue/15 my-1 border-t dark:border-white/15"
                />
              )}
              <button
                type="button"
                role="menuitem"
                className={`${item} ${entry.danger ? 'text-error dark:text-orange' : ''}`}
                onClick={() => {
                  // Focus goes back to the trigger first, so a dialog the action opens records
                  // the trigger as its opener and returns focus there when it closes.
                  close(true);
                  entry.onSelect();
                }}
              >
                {entry.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

ActionMenu.displayName = 'ActionMenu';
