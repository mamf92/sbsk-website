import { afterEach, describe, expect, it } from 'vitest';
import { dieFaceSvg, PIPS } from './dieFace';
import { setDieFavicon } from './favicon';

afterEach(() => {
  document.head.innerHTML = '';
});

describe('dieFaceSvg', () => {
  it.each([1, 2, 3, 4, 5, 6])('draws %i pips for face %i', (face) => {
    expect(dieFaceSvg(face).match(/<circle/g)).toHaveLength(PIPS[face].length);
    expect(PIPS[face]).toHaveLength(face);
  });

  it('falls back to six for a face that does not exist', () => {
    expect(dieFaceSvg(9).match(/<circle/g)).toHaveLength(6);
  });
});

describe('setDieFavicon', () => {
  it('replaces every existing icon with one SVG data URL of that face', () => {
    document.head.innerHTML =
      '<link rel="icon" href="/a.svg"><link rel="icon" href="/a.ico"><link rel="manifest" href="/m">';
    setDieFavicon(3);
    const icons = document.head.querySelectorAll('link[rel~="icon"]');
    expect(icons).toHaveLength(1);
    const href = (icons[0] as HTMLLinkElement).href;
    expect(href.startsWith('data:image/svg+xml,')).toBe(true);
    expect(decodeURIComponent(href.slice('data:image/svg+xml,'.length))).toBe(dieFaceSvg(3));
    expect(document.head.querySelector('link[rel="manifest"]')).not.toBeNull();
  });

  it('can change it again', () => {
    setDieFavicon(1);
    setDieFavicon(5);
    expect(document.head.querySelectorAll('link[rel~="icon"]')).toHaveLength(1);
  });
});
