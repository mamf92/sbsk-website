// Renders the app icon PNGs in public/ and public/favicon.svg from one description.
//
//   node scripts/generate-pwa-icons.mjs            straight-on six (the icon in use)
//   node scripts/generate-pwa-icons.mjs --tilted   the die tilted 10 degrees (the alternative)
//
// Colours are --color-darkblue and --color-orange from src/index.css. The die is kept inside
// the 80 % safe circle so the same artwork works as a maskable icon.
import { chromium } from 'playwright';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
const tilted = process.argv.includes('--tilted');

const NAVY = '#002f5f';
const ORANGE = '#f29d35';
const half = 300; // half of the die's side on the 1024 canvas
const px = 144;
const py = 162;
const pips = [
  [-px, -py],
  [px, -py],
  [-px, 0],
  [px, 0],
  [-px, py],
  [px, py],
]
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="64" fill="#fff"/>`)
  .join('');
const artwork =
  `<rect width="1024" height="1024" fill="${NAVY}"/>` +
  `<g transform="translate(512 512) rotate(${tilted ? -10 : 0})">` +
  `<rect x="${-half}" y="${-half}" width="${2 * half}" height="${2 * half}" rx="118" fill="${ORANGE}"/>${pips}</g>`;
const svg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}">${artwork}</svg>`;

const targets = [
  ['pwa-192.png', 192],
  ['pwa-512.png', 512],
  ['pwa-maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
];

// Same lookup as playwright.config.ts: use a preinstalled Chromium when there is one.
const executablePath = [process.env.PLAYWRIGHT_CHROMIUM_PATH, '/opt/pw-browsers/chromium'].find(
  (path) => path && existsSync(path),
);
const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size] of targets) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${svg(size)}</body>`);
  await page.screenshot({ path: out(name), clip: { x: 0, y: 0, width: size, height: size } });
}
await browser.close();

// The tab icon is just the die on a transparent background, like the one on the page.
writeFileSync(
  out('favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect x="4" y="4" width="172" height="172" rx="30" fill="${ORANGE}"/>` +
    [
      [58, 52],
      [122, 52],
      [58, 90],
      [122, 90],
      [58, 128],
      [122, 128],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff"/>`)
      .join('') +
    `</svg>\n`,
);
console.log(`Wrote icons (${tilted ? 'tilted' : 'straight'})`);
