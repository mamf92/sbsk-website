import * as React from 'react';
import { Link } from './Link';
import { Button } from './Buttons';
import { IconButton } from './IconButton';
import { Dialog } from './Dialog';
import { clampAspect, cropUrl, hotspotPosition } from '../../utils/sanityImage';
import type { SanityImageValue } from './SanityImage';
import { safeExternalUrl } from '../../utils/safeUrl';

type CarouselProps = Omit<React.HTMLAttributes<HTMLElement>, 'children'> & {
  images: SanityImageValue[];
  /** Index shown first. Clamped into range; defaults to 0. */
  initialIndex?: number;
  /** Names the region for assistive tech. Defaults to a generic label. */
  label?: string;
  /**
   * `print`: the photo sits on cream paper with an orange hard shadow and the caption is written
   * on the paper, the same frame `PhotoPrint` gives an inline photo. `hairline` (default): a
   * black or white hairline and a tinted caption strip.
   */
  frame?: 'hairline' | 'print';
};

// Layout-driven, not photo-driven, unlike `SanityImage`'s own aspect clamp: the box has to stay
// the same shape as the reader pages through photos of different ratios (a real photo set can
// range from ~1.5:1 to ~2.9:1), so it's fixed rather than computed per image.
const MAIN_ASPECT = 3 / 2;

// A finger drag has to clear this many CSS pixels, and be more horizontal than vertical, before
// it counts as a page rather than a vertical scroll passing through the image.
const SWIPE_THRESHOLD = 40;

function clampIndex(index: number, length: number) {
  return Math.min(Math.max(index, 0), Math.max(length - 1, 0));
}

// The photo viewer's width cap on a wide screen. A photo stretched edge to edge on a 27-inch
// monitor is bigger than the eye takes in at once and shows every compression artefact; the
// usual desktop viewer (Flickr, Google Photos, Medium) leaves the photo a margin of dark
// scrim instead. Below this the cap is the viewport itself.
const LIGHTBOX_MAX_WIDTH = '72rem';
const LIGHTBOX_SIZES = `(min-width: 768px) min(${LIGHTBOX_MAX_WIDTH}, 100vw - 10rem), 100vw`;

/**
 * The viewer's sources for one photo: its own shape (clamped to the band `SanityImage` uses),
 * never wider than the file. Shared by the `<img>` and the neighbour preload, so the preload
 * fetches exactly the candidate the browser will pick when the reader pages there.
 */
function lightboxSources(image: SanityImageValue) {
  const dimensions = image.asset?.metadata?.dimensions;
  const naturalAspect =
    dimensions?.aspectRatio ??
    (dimensions?.width && dimensions?.height ? dimensions.width / dimensions.height : undefined);
  const aspect = clampAspect(naturalAspect);
  const widths = [960, 1440, 1920]
    .map((width) => (dimensions?.width ? Math.min(width, dimensions.width) : width))
    .filter((width, i, all) => all.indexOf(width) === i);
  return {
    src: cropUrl(image, 1920, aspect),
    srcSet: widths.map((width) => `${cropUrl(image, width, aspect)} ${width}w`).join(', '),
    naturalWidth: dimensions?.width,
  };
}

export const Carousel = React.forwardRef<HTMLElement, CarouselProps>(
  (
    {
      className = '',
      images,
      initialIndex = 0,
      label = 'Bildekarusell',
      frame = 'hairline',
      ...props
    },
    ref,
  ) => {
    const print = frame === 'print';
    const [index, setIndex] = React.useState(() => clampIndex(initialIndex, images.length));
    const [lightboxOpen, setLightboxOpen] = React.useState(false);
    const count = images.length;

    // A drag start, and whether it already crossed the swipe threshold — read by the image's
    // `onClick` so a swipe that ends over the image doesn't also open the lightbox. Refs, not
    // state: neither value should ever cause a render on its own.
    const dragStart = React.useRef<{ x: number; y: number; type: string } | null>(null);
    const didSwipe = React.useRef(false);

    // Warm the photos either side while the viewer is open, so the arrow keys page to a photo
    // that is already there instead of an empty box filling in.
    React.useEffect(() => {
      if (!lightboxOpen || count < 2) return;
      for (const offset of [-1, 1]) {
        const { src, srcSet } = lightboxSources(images[(index + offset + count) % count]);
        const preload = new Image();
        preload.sizes = LIGHTBOX_SIZES;
        preload.srcset = srcSet;
        preload.src = src;
      }
    }, [lightboxOpen, index, images, count]);

    if (count === 0) return null;

    const current = images[index];
    const hasControls = count > 1;
    const prev = () => setIndex((i) => (i - 1 + count) % count);
    const next = () => setIndex((i) => (i + 1) % count);
    const closeLightbox = () => setLightboxOpen(false);
    // A click on the scrim around the photo closes the viewer, as every desktop photo viewer
    // does. Only a click on the empty layer itself: one on the photo, a button or the caption
    // has a different target. A touch swipe that lifts off the photo can land its click here,
    // so a swipe still in flight is consumed rather than read as "close".
    const closeOnScrim = (event: React.MouseEvent) => {
      if (event.target !== event.currentTarget) return;
      if (didSwipe.current) {
        didSwipe.current = false;
        return;
      }
      closeLightbox();
    };

    const onKeyDown = (event: React.KeyboardEvent) => {
      if (!hasControls) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        next();
      }
    };

    // Touch and pen only — `pointerType === 'mouse'` bails immediately, so a mouse drag is
    // just a drag (native image drag, text selection) and a mouse click always opens the
    // lightbox with no swipe-vs-click ambiguity to suppress.
    const onImagePointerDown = (event: React.PointerEvent) => {
      dragStart.current = { x: event.clientX, y: event.clientY, type: event.pointerType };
      didSwipe.current = false;
    };

    const onImagePointerUp = (event: React.PointerEvent) => {
      const start = dragStart.current;
      dragStart.current = null;
      if (!start || start.type === 'mouse') return;

      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
        didSwipe.current = true;
        if (dx > 0) prev();
        else next();
      }
    };

    const onImageClick = () => {
      // A swipe that lifted over the image fires this `click` right behind it (the browser's
      // own tap-to-click synthesis). Consume the flag rather than checking it — the next click
      // is a fresh tap and must open the lightbox again.
      if (didSwipe.current) {
        didSwipe.current = false;
        return;
      }
      setLightboxOpen(true);
    };

    const dimensions = current.asset?.metadata?.dimensions;
    const candidates = [480, 720, 960]
      .map((width) => (dimensions?.width ? Math.min(width, dimensions.width) : width))
      .filter((width, i, all) => all.indexOf(width) === i);

    const lightbox = lightboxSources(current);

    const creditUrl = safeExternalUrl(current.imageSourceUrl);
    const credit =
      current.imageSourceName && creditUrl ? (
        <Link
          href={creditUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="inherit"
          className="underline"
        >
          Foto: {current.imageSourceName}
        </Link>
      ) : null;

    const imageLabel = current.alt
      ? `Vis «${current.alt}» i full størrelse`
      : 'Vis bildet i full størrelse';

    // Shared between the inline strip and the lightbox — both page the same `index`, so the
    // arrows have to be one piece of JSX rather than two copies that could drift apart.
    const arrowControls = hasControls ? (
      <>
        <span className="absolute top-1/2 left-2 -translate-y-1/2">
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            icon="left"
            aria-label="Forrige bilde"
            onClick={prev}
          />
        </span>
        <span className="absolute top-1/2 right-2 -translate-y-1/2">
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            icon="right"
            aria-label="Neste bilde"
            onClick={next}
          />
        </span>
      </>
    ) : null;

    const tickRow = hasControls ? (
      <>
        {/* The one position indicator, at every breakpoint — a paginated row of desktop
            thumbnails used to sit alongside this, but paging through undifferentiated
            photos didn't make "which one is this" any clearer than the ticks already do, so
            it's gone rather than kept as a second, redundant control. Square, not circular:
            the brand's zero-radius rule rules out a dot, and unlike Instagram's own
            (non-interactive) dots these are real, tappable, labelled buttons. */}
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-1.5">
          {images.map((_image, i) => (
            <button
              key={i}
              type="button"
              // `aria-pressed`, not `aria-current`: this is the same "which one of a small
              // row of buttons is selected" shape `Chip` and `Segmented` already use, so a
              // screen reader hears it the same way. The 24px button is the tap target;
              // `--shadow-1` (src/index.css) — the same hard offset shadow every other
              // "raised" surface in the system reads — lands on the small mark below instead
              // of the invisible outer button, so it draws where the fill actually is rather
              // than as a stray corner shadow on empty space. It used to be `--shadow-inset-1`,
              // the hard *inset* shadow the now-removed `segment` utility read off
              // `aria-pressed` for a joined control pressed into its group — borrowed because
              // it was the nearest existing "this one is selected" affordance at the time. A
              // carousel tick isn't joined to anything, though, and reads as raised like every
              // other selected surface in the system, so it takes the offset shadow instead.
              //
              // An offset shadow paints outside the mark, onto the panel — `surface-dark` /
              // `-light` already guarantee that contrast — so the mark itself is free to fill
              // with `bg-current` instead of staying hollow. (The earlier inset shadow could
              // not: it paints *inside* the mark, and `currentColor` is chosen to match the
              // panel's own text, so a filled mark and an inset shadow in the same colour
              // would have painted directly on top of each other and vanished.)
              aria-pressed={i === index}
              aria-label={`Bilde ${i + 1} av ${count}`}
              onClick={() => setIndex(i)}
              className="focus-visible:outline-focus-ring flex size-6 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
              <span
                className={[
                  'ease-standard size-2.5 border border-current transition-[box-shadow,background-color] duration-(--duration-fast)',
                  i === index ? 'shadow-1 bg-current' : '',
                ].join(' ')}
              />
            </button>
          ))}
        </div>
        <p className="sr-only" role="status">
          {`Bilde ${index + 1} av ${count}${current.alt ? ': ' + current.alt : ''}`}
        </p>
      </>
    ) : null;

    return (
      <section
        ref={ref}
        aria-roledescription="karusell"
        aria-label={label}
        onKeyDown={onKeyDown}
        // The literal vh budget belongs to the whole component, not just the photo: the tick
        // row and the caption strip are `shrink-0` below, so the flex algorithm shrinks only
        // the photo box when the sum would exceed the cap.
        className={['flex max-h-[80vh] w-full flex-col gap-2 lg:max-h-[60vh]', className].join(' ')}
        {...props}
      >
        <figure
          className={
            print
              ? 'bg-cream text-darkestblue surface-light flex min-h-0 flex-col gap-2 border border-black p-2 shadow-[var(--shadow-accent-2)] sm:p-3'
              : 'flex min-h-0 flex-col border border-black dark:border-white'
          }
        >
          <div
            className={`relative aspect-[3/2] min-h-0 w-full shrink ${print ? 'border border-black' : ''}`}
          >
            <button
              type="button"
              aria-label={imageLabel}
              onClick={onImageClick}
              onPointerDown={onImagePointerDown}
              onPointerUp={onImagePointerUp}
              // `pan-y`, not `none`: the swipe only reads the horizontal delta, so vertical
              // page scroll has to keep working for a finger that lands on the photo.
              className="focus-visible:outline-focus-ring block h-full w-full cursor-zoom-in touch-pan-y focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
              <img
                src={cropUrl(current, 960, MAIN_ASPECT)}
                srcSet={candidates
                  .map((width) => `${cropUrl(current, width, MAIN_ASPECT)} ${width}w`)
                  .join(', ')}
                sizes="(min-width: 1024px) 50vw, 100vw"
                alt={current.alt ?? ''}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: hotspotPosition(current) }}
                className="block h-full w-full object-cover"
              />
            </button>
            {arrowControls}
          </div>
          {current.caption || credit ? (
            <figcaption
              className={
                print
                  ? 'font-body shrink-0 px-1 pb-0.5 text-sm'
                  : 'shrink-0 border-t border-black bg-current/10 px-3 py-2 text-sm dark:border-white'
              }
            >
              {current.caption ? (
                <span className={`block ${print ? 'font-heading font-bold' : ''}`}>
                  {current.caption}
                </span>
              ) : null}
              {credit ? <span className="mt-0.5 block text-xs opacity-80">{credit}</span> : null}
            </figcaption>
          ) : null}
        </figure>

        {tickRow}

        {lightboxOpen ? (
          <Dialog
            size="media"
            title={label}
            headerEnd={
              <IconButton icon="close" label="Lukk" variant="filled" onClick={closeLightbox} />
            }
            onClose={closeLightbox}
            onKeyDown={onKeyDown}
            onClick={closeOnScrim}
            // Any new press starts a new gesture, so a swipe flag left over from a swipe whose
            // click landed on the photo (and so was never consumed) can't swallow this tap.
            // The photo's own `onPointerDown` runs first and resets it the same way.
            onPointerDown={() => {
              didSwipe.current = false;
            }}
          >
            <div
              onClick={closeOnScrim}
              // `mt-auto` here and `mb-auto` on the ticks centre photo, ticks and caption as one
              // group, so the ticks sit right under the photo, not at the bottom of the screen.
              // On a phone the arrows sit over the photo's edges, as they do inline. From `md`
              // the gutter holds them, so they sit beside the photo on the scrim instead.
              className="relative mt-auto flex min-h-0 items-center justify-center md:px-16 md:py-2"
            >
              <img
                src={lightbox.src}
                srcSet={lightbox.srcSet}
                sizes={LIGHTBOX_SIZES}
                alt={current.alt ?? ''}
                decoding="async"
                onPointerDown={onImagePointerDown}
                onPointerUp={onImagePointerUp}
                // Never wider than the cap, and never wider than the file: a small photo is
                // shown at its own size rather than blown up.
                // Height: `10rem` leaves room for the header, ticks and one caption line so
                // the group can be centred. `100%` is the fallback when a long caption or
                // wrapped ticks need more: the stage is a flex item in a fixed-height column,
                // so its shrunk height is definite and the photo shrinks with it instead of
                // running under the controls.
                style={{
                  maxHeight: 'min(100%, calc(100dvh - 10rem))',
                  maxWidth: lightbox.naturalWidth
                    ? `min(100%, ${LIGHTBOX_MAX_WIDTH}, ${lightbox.naturalWidth}px)`
                    : `min(100%, ${LIGHTBOX_MAX_WIDTH})`,
                }}
                className="shadow-overlay touch-pan-y object-contain"
              />
              {arrowControls}
            </div>
            {/* The same square ticks as inline, so the viewer shows position the way the
                page does (Martin, 22 Dec). Its live region is the screen-reader half. */}
            <div className="mb-auto flex flex-col gap-2">
              {tickRow}
              {current.caption || credit ? (
                <p className="mx-auto max-w-[65ch] shrink-0 text-center text-sm text-white/80">
                  {current.caption}
                  {current.caption && credit ? ' — ' : null}
                  {credit}
                </p>
              ) : null}
            </div>
          </Dialog>
        ) : null}
      </section>
    );
  },
);

Carousel.displayName = 'Carousel';
