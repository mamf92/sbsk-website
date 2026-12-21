import { Link } from '../../components/ui/Link';
import { PhotoPrint, type PrintTilt } from '../../components/ui/PhotoPrint';
import type { SanityImageValue } from '../../components/ui/SanityImage';
import { clampAspect, cropUrl, hotspotPosition, MAX_IMAGE_HEIGHT } from '../../utils/sanityImage';
import { safeExternalUrl } from '../../utils/safeUrl';
import type { PhotoRowBlock, PostImageBlock } from './arrangePostContent';

/**
 * Portable Text for the new post page: the same text styles as `components`, with every photo
 * as a `PhotoPrint`. Feed it content that went through `arrangePostContent`, which decides
 * float, full width or a row.
 */

function photoCredit(value: SanityImageValue) {
  const url = safeExternalUrl(value.imageSourceUrl);
  return value.imageSourceName && url ? (
    <Link
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      variant="inherit"
      className="underline"
    >
      Foto: {value.imageSourceName}
    </Link>
  ) : null;
}

function naturalAspect(value: SanityImageValue) {
  const d = value.asset?.metadata?.dimensions;
  return clampAspect(d?.aspectRatio ?? (d?.width && d?.height ? d.width / d.height : undefined));
}

function Photo({
  value,
  aspect,
  width,
}: {
  value: SanityImageValue;
  aspect: number;
  width: number;
}) {
  const max = value.asset?.metadata?.dimensions?.width;
  const widths = [width, Math.round(width * 1.5), width * 2]
    .map((w) => (max ? Math.min(w, max) : w))
    .filter((w, i, all) => all.indexOf(w) === i);
  return (
    <img
      src={cropUrl(value, width, aspect)}
      srcSet={widths.map((w) => `${cropUrl(value, w, aspect)} ${w}w`).join(', ')}
      sizes={`(max-width: ${width}px) 100vw, ${width}px`}
      width={width}
      height={Math.round(width / aspect)}
      alt={value.alt ?? ''}
      loading="lazy"
      decoding="async"
      style={{ objectPosition: hotspotPosition(value) }}
      className="block h-auto w-full"
    />
  );
}

/** A single photo: beside the text when there is enough of it, else across the column. */
export function PrintImage({ value, index }: { value: PostImageBlock; index: number }) {
  const aspect = naturalAspect(value);
  const float = value.layout === 'float';
  const side = value.alignment === 'venstre' ? 'left' : 'right';
  const tilt: PrintTilt = float
    ? side === 'left'
      ? 'left'
      : 'right'
    : index % 2
      ? 'left'
      : 'right';
  // Full width up to the height cap, so a portrait shot stays a print and not a wall.
  const width = Math.round(aspect * MAX_IMAGE_HEIGHT);
  const placement = float
    ? side === 'left'
      ? 'md:float-left md:mr-6 md:mb-3 md:w-[45%]'
      : 'md:float-right md:ml-6 md:mb-3 md:w-[45%]'
    : 'mx-auto clear-both';
  return (
    <div
      className={`my-2 w-full ${placement}`}
      style={float ? undefined : { maxWidth: `${width + 26}px` }}
    >
      <PhotoPrint tilt={tilt} caption={value.caption} credit={photoCredit(value)}>
        <Photo value={value} aspect={aspect} width={width} />
      </PhotoPrint>
    </div>
  );
}

/**
 * Photos in a row: one shared shape, so the prints line up. Portrait if most are portrait. With
 * an odd count the last print takes the whole row, so no print stands alone in a half.
 */
export function PhotoRow({ value }: { value: PhotoRowBlock }) {
  const portrait = value.images.filter((image) => naturalAspect(image) < 1).length;
  const aspect = portrait * 2 > value.images.length ? 4 / 5 : 4 / 3;
  const odd = value.images.length % 2 === 1;
  return (
    <ul className="clear-both my-2 grid gap-6 sm:grid-cols-2" aria-label="Bilder">
      {value.images.map((image, i) => {
        const last = odd && i === value.images.length - 1;
        return (
          <li key={image._key} className={last ? 'sm:col-span-2' : ''}>
            <PhotoPrint
              tilt={i % 2 ? 'left' : 'right'}
              caption={image.caption}
              credit={photoCredit(image)}
            >
              <Photo value={image} aspect={last ? 16 / 9 : aspect} width={last ? 960 : 480} />
            </PhotoPrint>
          </li>
        );
      })}
    </ul>
  );
}
