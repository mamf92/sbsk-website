/**
 * The illustration for each badge, keyed by slug: text-free art in the house style
 * (docs/IMAGE_DESIGN_LANGUAGE.md), painted on navy #002F5F and shown cropped to a circle by
 * `BadgeMedal`. Made with gpt-image-2; the prompts are in the project files
 * (`member-portal-redesign/badge-art/generate-badges.py`). A slug from a newer migration with no
 * art yet gets undefined, and the medal shows the badge's initial instead.
 */
const files = import.meta.glob<string>('../assets/images/badges/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const BY_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.replace(/^.*\/(.+)\.webp$/, '$1'), url]),
);

export function badgeArt(slug: string): string | undefined {
  return BY_SLUG[slug];
}
