/**
 * Runs after `ng build` (npm "postbuild") and derives, from the prerendered pages themselves:
 *  - sitemap.xml and llms.txt, so they always list exactly the pages that were published
 *  - 404.html, which the host serves with a 404 status for unknown URLs
 *
 * Usage: node scripts/finalize-build.js [build output directory] [--update-public]
 * --update-public also refreshes the committed copies, used if this step ever does not run.
 */
const fs = require('fs');
const path = require('path');
const { buildLlmsTxt } = require('./build-llms-txt');
const { buildSitemap } = require('./build-sitemap');
const { readPageMetadata } = require('./read-page-metadata');

const DEFAULT_OUTPUT_DIR = path.join(__dirname, '..', 'dist', 'stevsant26');
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const NOT_FOUND_ROUTE = '/not-found';

function publishNotFoundPage(browserDir) {
  const notFoundDir = path.join(browserDir, NOT_FOUND_ROUTE);
  fs.copyFileSync(path.join(notFoundDir, 'index.html'), path.join(browserDir, '404.html'));
  // Left in place, it would be a second address for the error page, served with a 200 status.
  fs.rmSync(notFoundDir, { recursive: true });
}

function readIndexablePages(outputDir, browserDir) {
  const { routes } = JSON.parse(
    fs.readFileSync(path.join(outputDir, 'prerendered-routes.json'), 'utf8'),
  );
  return Object.keys(routes)
    .filter((route) => route !== '/login' && route !== NOT_FOUND_ROUTE)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((route) => {
      const html = fs.readFileSync(path.join(browserDir, route, 'index.html'), 'utf8');
      const page = { route, ...readPageMetadata(html) };
      if (!page.title || !page.description || !page.canonicalUrl) {
        throw new Error(`${route} was prerendered without a title, description or canonical URL`);
      }
      const canonicalPath = new URL(page.canonicalUrl).pathname;
      if (canonicalPath !== route) {
        throw new Error(`${route} was prerendered with the metadata of ${canonicalPath}`);
      }
      return page;
    });
}

function main() {
  const args = process.argv.slice(2);
  const outputDir = path.resolve(args.find((arg) => !arg.startsWith('--')) ?? DEFAULT_OUTPUT_DIR);
  const browserDir = path.join(outputDir, 'browser');

  const pages = readIndexablePages(outputDir, browserDir);
  const files = {
    'sitemap.xml': buildSitemap(pages.map((page) => page.canonicalUrl)),
    'llms.txt': buildLlmsTxt(pages),
  };
  const targets = args.includes('--update-public') ? [browserDir, PUBLIC_DIR] : [browserDir];
  for (const dir of targets) {
    for (const [name, content] of Object.entries(files)) {
      fs.writeFileSync(path.join(dir, name), content);
    }
  }
  if (fs.existsSync(path.join(browserDir, NOT_FOUND_ROUTE))) publishNotFoundPage(browserDir);
  console.log(`Finalized build: ${pages.length} pages in sitemap.xml and llms.txt, 404.html ready`);
}

main();
