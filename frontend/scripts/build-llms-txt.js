const SITE_NAME_SUFFIX = / \| StevSant$/;

const SECTIONS = [
  ['Proyectos', '/projects/'],
  ['Experiencia', '/experience/'],
  ['Competencias', '/competitions/'],
  ['Eventos', '/events/'],
];

/** Builds llms.txt (https://llmstxt.org) from the metadata of the prerendered pages. */
function buildLlmsTxt(pages) {
  const home = pages.find((page) => page.route === '/');
  const toLink = (page) =>
    `- [${page.title.replace(SITE_NAME_SUFFIX, '')}](${page.canonicalUrl}): ${page.description}`;
  const isDetail = (page) => SECTIONS.some(([, prefix]) => page.route.startsWith(prefix));

  const blocks = [`# ${home.title}`, `> ${home.description}`];
  const addSection = (heading, sectionPages) => {
    if (sectionPages.length > 0) {
      blocks.push(`## ${heading}`, sectionPages.map(toLink).join('\n'));
    }
  };
  addSection(
    'Páginas',
    pages.filter((page) => page !== home && !isDetail(page)),
  );
  for (const [heading, prefix] of SECTIONS) {
    addSection(
      heading,
      pages.filter((page) => page.route.startsWith(prefix)),
    );
  }
  return `${blocks.join('\n\n')}\n`;
}

module.exports = { buildLlmsTxt };
