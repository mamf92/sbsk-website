import * as React from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Buttons';
import { IconButton } from './IconButton';
import type { ButtonSize, ButtonVariant } from './buttonClasses';
import { NB_CALENDAR_LABELS, type AddToCalendarLabels } from './calendarLabels';
import {
  googleCalendarAndroidUrl,
  googleCalendarUrl,
  outlookCalendarUrl,
} from '../../utils/calendarLinks';
import { eventIcsTimes } from '../../utils/eventIcsFiles';
import { eventIcsUrl, loadEventIcsIndex, type EventIcsIndex } from '../../utils/eventIcsIndex';
import {
  downloadIcs,
  isAndroidBrowser,
  openInAppleCalendar,
  type IcsEventInput,
} from '../../utils/ics';

type AddToCalendarProps = {
  /**
   * One event, or several (a festival programme). Apple Calendar and the file take all of
   * them. Google and Outlook take one event in a link, so several need `span`.
   */
  event: IcsEventInput | IcsEventInput[];
  /**
   * For several events: the single entry Google and Outlook get (the whole date range). The
   * menu says so under both. Without it, several events offer only the file choices.
   */
  span?: IcsEventInput;
  /** The `.ics` file name for Apple Calendar and the download. */
  filename: string;
  /** The visible text of the trigger. Ignored when `iconOnly`. */
  label: string;
  /** The trigger's accessible name when it must say more than `label` (which event). */
  ariaLabel?: string;
  /** A square calendar icon instead of a text button. Needs `ariaLabel`. */
  iconOnly?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /**
   * Draws the trigger as an underlined text link in this class (the programme heading's
   * actions are links, not buttons) instead of a `Button`.
   */
  linkClassName?: string;
  labels?: AddToCalendarLabels;
};

// One 44px row per choice, as in `ProfileMenu`, but on the light/dark panel `Dropdown` uses,
// since this opens on every kind of surface. `hover:` is already gated to real pointers.
const row =
  'flex min-h-control-md w-full cursor-pointer flex-col justify-center px-4 py-1 text-left font-body text-base ' +
  'font-bold text-darkestblue no-underline hover:bg-gray-100 focus-visible:bg-gray-100 ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 ' +
  'focus-visible:outline-focus-ring dark:text-white dark:hover:bg-white/10 ' +
  'dark:focus-visible:bg-white/10';

const PANEL_WIDTH = 224;
const GUTTER = 8;

type Placement = { top?: number; bottom?: number; left: number; minWidth: number };

/**
 * «Legg i kalenderen» as a menu: Apple Calendar, Google Calendar, Outlook, or the file. A bare
 * `.ics` download is not enough: on a phone it lands in Files, and nothing says which calendar
 * should take it. Every add-to-calendar control on the site is this one.
 *
 * The panel is portalled to `<body>` and positioned from the trigger, because the hero bands
 * that hold these buttons are `overflow-hidden` and would clip an absolutely placed panel. It
 * follows the trigger on scroll and resize.
 */
export function AddToCalendar({
  event,
  span,
  filename,
  label,
  ariaLabel,
  iconOnly = false,
  variant = 'primary',
  size = 'md',
  className = '',
  linkClassName,
  labels = NB_CALENDAR_LABELS,
}: AddToCalendarProps) {
  const [open, setOpen] = React.useState(false);
  const [placement, setPlacement] = React.useState<Placement | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const menuId = React.useId();
  const single = Array.isArray(event) ? undefined : event;
  const linked = single ?? span;
  // The ids with a prebuilt .ics file on our site, so the tap on «Apple Kalender» can use the
  // real file on iPhone (see `openInAppleCalendar`). Asked for on mount, not on open: the tap
  // reads it at once and must not miss it on a slow connection.
  const prebuilt = React.useRef<EventIcsIndex>(new Map());
  React.useEffect(() => {
    void loadEventIcsIndex().then((ids) => (prebuilt.current = ids));
  }, []);
  const googleWeb = linked ? googleCalendarUrl(linked) : undefined;
  const android = isAndroidBrowser();

  const hint = <span className="block text-xs font-normal opacity-80">{labels.wholeHint}</span>;

  const rows = () =>
    Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  function close(focusTrigger = false) {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }

  function focusRow(index: number) {
    const all = rows();
    if (all.length) all[(index + all.length) % all.length].focus();
  }

  function place() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const minWidth = Math.max(rect.width, PANEL_WIDTH);
    const left = Math.min(
      Math.max(GUTTER, rect.left),
      Math.max(GUTTER, window.innerWidth - minWidth - GUTTER),
    );
    // Rows are 44px; four plus padding, and two hint lines, is under 260px. Open upward when below is too tight.
    const below = window.innerHeight - rect.bottom;
    setPlacement(
      below < 260 && rect.top > below
        ? { bottom: window.innerHeight - rect.top + 4, left, minWidth }
        : { top: rect.bottom + 4, left, minWidth },
    );
  }

  function openMenu(focusFirst: boolean) {
    place();
    setOpen(true);
    if (focusFirst) requestAnimationFrame(() => focusRow(0));
  }

  React.useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', outside);
    // Follow the trigger rather than close: a phone's address bar fires resize and scroll
    // events as it slides, and a menu that closed on them would vanish under the finger.
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  function onTriggerKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      openMenu(true);
    } else if (e.key === 'Escape' && open) {
      close(true);
    }
  }

  function onPanelKeyDown(e: React.KeyboardEvent) {
    const current = rows().indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') focusRow(current + 1);
    else if (e.key === 'ArrowUp') focusRow(current - 1);
    else if (e.key === 'Home') focusRow(0);
    else if (e.key === 'End') focusRow(-1);
    else if (e.key === 'Escape') close(true);
    else if (e.key === 'Tab') setOpen(false);
    else return;
    if (e.key !== 'Tab') e.preventDefault();
  }

  const triggerProps = {
    ref: triggerRef,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
    // `detail` is 0 for Enter and Space, so a keyboard user lands on the first choice: the
    // panel is portalled, so Tab from the trigger would not reach it.
    onClick: (e: React.MouseEvent) => (open ? close() : openMenu(e.detail === 0)),
    onKeyDown: onTriggerKeyDown,
  };

  return (
    <>
      {iconOnly ? (
        <IconButton
          icon="calendarAdd"
          label={ariaLabel ?? label}
          size={size === 'xs' || size === 'sm' ? 'sm' : 'md'}
          className={className}
          {...triggerProps}
        />
      ) : linkClassName ? (
        <button type="button" className={linkClassName} aria-label={ariaLabel} {...triggerProps}>
          {label}
        </button>
      ) : (
        <Button
          variant={variant}
          size={size}
          icon="expand"
          className={className}
          aria-label={ariaLabel}
          {...triggerProps}
        >
          {label}
        </Button>
      )}
      {open &&
        placement &&
        createPortal(
          <div
            ref={panelRef}
            id={menuId}
            role="menu"
            aria-label={labels.menu}
            onKeyDown={onPanelKeyDown}
            style={{
              top: placement.top,
              bottom: placement.bottom,
              left: placement.left,
              minWidth: placement.minWidth,
            }}
            className="border-darkestblue shadow-2 dark:bg-darkestblue fixed z-50 max-w-[calc(100vw-1rem)] border bg-white py-1 dark:border-white"
          >
            <button
              type="button"
              role="menuitem"
              className={row}
              onClick={() => {
                close();
                // A file from the last build is used only while its times match the event
                // shown: the page reads Sanity live, the files are rebuilt nightly.
                const uid = single?.uid;
                const current =
                  uid !== undefined && prebuilt.current.get(uid) === eventIcsTimes(single!);
                openInAppleCalendar(event, filename, current ? eventIcsUrl(uid) : undefined);
              }}
            >
              {labels.apple}
            </button>
            {linked && (
              <>
                <a
                  role="menuitem"
                  className={row}
                  // On Android the app opens if it is installed, else the same web page.
                  href={android ? googleCalendarAndroidUrl(googleWeb!) : googleWeb}
                  target={android ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  onClick={() => close()}
                >
                  {labels.google}
                  {span && !single && hint}
                </a>
                <a
                  role="menuitem"
                  className={row}
                  href={outlookCalendarUrl(linked)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => close()}
                >
                  {labels.outlook}
                  {span && !single && hint}
                </a>
              </>
            )}
            <button
              type="button"
              role="menuitem"
              className={row}
              onClick={() => {
                close();
                downloadIcs(event, filename);
              }}
            >
              {labels.file}
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

AddToCalendar.displayName = 'AddToCalendar';
