import { dieFaceSvg } from './dieFace';

/**
 * Easter egg: show a die face as the browser-tab icon. Called when the dice in the header or
 * footer land, so the tab matches the die on the page.
 *
 * It replaces the `<link rel="icon">` elements rather than editing `href`, because some
 * browsers keep showing the icon they already loaded when only the attribute changes. The
 * SVG travels as a `data:` URL, which the `img-src` directive in `src/security/csp.ts` allows.
 * A page reload goes back to the icon in `index.html`.
 */
export function setDieFavicon(face: number): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/svg+xml';
  link.href = `data:image/svg+xml,${encodeURIComponent(dieFaceSvg(face))}`;
  document.head.querySelectorAll('link[rel~="icon"]').forEach((el) => el.remove());
  document.head.appendChild(link);
}
