/**
 * Renders card.html to the 1200x630 link-preview image.
 *
 * Usage: node scripts/og-image/render.js public/og-image-v1.png
 * Images are cached for a year: when the card changes, bump the version in the file name, in
 * `socialImagePath` (src/environments) and in src/index.html.
 */
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('@playwright/test');

async function main() {
  const output = process.argv[2];
  if (!output) throw new Error('Usage: node scripts/og-image/render.js <output.png>');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.goto(pathToFileURL(path.join(__dirname, 'card.html')).href);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: output });
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
