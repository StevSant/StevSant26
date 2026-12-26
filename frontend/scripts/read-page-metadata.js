const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

function decode(text) {
  return text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name]);
}

/** Reads what a prerendered page says about itself. */
function readPageMetadata(html) {
  const read = (pattern) => decode(pattern.exec(html)?.[1] ?? '');
  return {
    title: read(/<title>([^<]*)<\/title>/),
    description: read(/<meta name="description" content="([^"]*)"/),
    canonicalUrl: read(/<link rel="canonical" href="([^"]*)"/),
  };
}

module.exports = { readPageMetadata };
