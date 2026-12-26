/**
 * Downloads the Material Symbols files served from public/fonts:
 *   - a small subset with the icons listed in icon-subset-names.json (public pages)
 *   - the complete font (dashboard, and content-section icons outside the subset)
 *
 * Usage: node scripts/build-icon-font.js <version>
 * public/fonts is cached as immutable, so pass a new version whenever the list changes and update
 * the file names in src/styles/fonts.css.
 */
const fs = require('fs');
const path = require('path');

const FONTS_DIR = path.join(__dirname, '..', 'public', 'fonts');
const NAMES = require('./icon-subset-names.json');
const CSS_ENDPOINT = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined';
const FULL_AXES = ':opsz,wght,FILL,GRAD@24,400,0..1,0';
const SUBSET_AXES = ':opsz,wght,FILL,GRAD@24,400,0,0';
// Google serves woff2 only to browsers that announce support for it.
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
};

async function download(cssUrl, fileName) {
  const cssResponse = await fetch(cssUrl, { headers: HEADERS });
  if (!cssResponse.ok)
    throw new Error(`Font CSS request failed (${cssResponse.status}): ${cssUrl}`);
  const fontUrl = (await cssResponse.text()).match(/url\((https:[^)]+)\) format\('woff2'\)/)?.[1];
  if (!fontUrl) throw new Error(`No woff2 file in the response for ${cssUrl}`);
  const fontResponse = await fetch(fontUrl);
  if (!fontResponse.ok) throw new Error(`Font download failed (${fontResponse.status})`);
  const bytes = Buffer.from(await fontResponse.arrayBuffer());
  fs.writeFileSync(path.join(FONTS_DIR, fileName), bytes);
  console.log(`${fileName}: ${(bytes.length / 1024).toFixed(1)} KB`);
}

async function main() {
  const version = process.argv[2];
  if (!version) throw new Error('Pass a version, for example: node scripts/build-icon-font.js v2');
  fs.mkdirSync(FONTS_DIR, { recursive: true });
  const names = [...new Set(NAMES)].sort().join(',');
  await download(
    `${CSS_ENDPOINT}${SUBSET_AXES}&icon_names=${names}`,
    `icons-subset-${version}.woff2`,
  );
  await download(`${CSS_ENDPOINT}${FULL_AXES}`, `icons-full-${version}.woff2`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
