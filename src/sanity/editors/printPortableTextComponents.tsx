import type { PortableTextComponents } from '@portabletext/react';
import { components } from './portableTextComponents';
import { PhotoRow, PrintImage } from './PostPrint';

/**
 * Portable Text for the new post page: the same text styles as `components`, with every photo
 * as a `PhotoPrint`. Feed it content that went through `arrangePostContent`, which decides
 * float, full width or a row.
 */
export const printComponents: PortableTextComponents = {
  ...components,
  types: {
    ...components.types,
    image: PrintImage,
    photoRow: PhotoRow,
  },
};
