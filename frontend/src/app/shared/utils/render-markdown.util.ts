type BlockType = 'paragraph' | 'ul' | 'ol' | 'code';

interface Block {
  type: BlockType;
  /** A list item keeps its nested bullets after a line break. */
  lines: string[];
}

const UNORDERED_ITEM = /^[-•]\s+(.*)/;
const ORDERED_ITEM = /^\d+[.)]\s+(.*)/;
const BOX_DRAWING = /[└├│─┌┐┘┤┬┴┼]/;
const LABELLED_ITEM = /^<strong>(.+?)<\/strong>\s*(.*)$/;
const LABELLED_LINE = /^\*\*[^*]+:\*\*\s*\S/;
/** The label must be closed by punctuation: "**AWS** integration…" is a sentence, not a label. */
const LABEL_END = /[.:]\s*$/;
const TEXT_SEPARATOR = /^[:.–—-]\s*/;
const MIN_LABELLED_ITEMS = 2;

function renderInline(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="md-code">$1</code>')
    .replace(/(^|[\s(])\*([^*\s](?:[^*]*[^*\s])?)\*(?=$|[\s.,;:)?!])/g, '$1<em>$2</em>');
}

function classifyLine(line: string): { type: BlockType; content: string } {
  const trimmed = line.trim();
  const unordered = UNORDERED_ITEM.exec(trimmed);
  if (unordered) return { type: 'ul', content: unordered[1] };
  const ordered = ORDERED_ITEM.exec(trimmed);
  if (ordered) return { type: 'ol', content: ordered[1] };
  if (/^\s+/.test(line) || BOX_DRAWING.test(line)) return { type: 'code', content: line };
  return { type: 'paragraph', content: trimmed };
}

/** Groups lines into blocks. A blank line ends a paragraph, but a list or diagram continues. */
function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let isAfterBlank = false;
  for (const line of text.split('\n')) {
    if (line.trim() === '') {
      isAfterBlank = true;
      continue;
    }
    const { type, content } = classifyLine(line);
    const current = blocks.at(-1);
    if (type === 'ul' && current?.type === 'ol' && /^\s/.test(line)) {
      current.lines.push(`${current.lines.pop()}\n${content}`);
      isAfterBlank = false;
      continue;
    }
    const continuesBlock = current?.type === type && !(type === 'paragraph' && isAfterBlank);
    if (current && continuesBlock) {
      if (type === 'code' && isAfterBlank) current.lines.push('');
      current.lines.push(content);
    } else {
      blocks.push({ type, lines: [content] });
    }
    isAfterBlank = false;
  }
  return blocks;
}

function renderItem(item: string): string {
  const [text, ...nested] = item.split('\n').map(renderInline);
  return nested.length ? `${text}${wrapList('ul', nested)}` : text;
}

/** After a label the explanation starts its own cell, so it starts like a sentence. */
function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function wrapList(tag: 'ul' | 'ol', items: string[]): string {
  return `<${tag} class="md-list">${items.map((item) => `<li>${item}</li>`).join('')}</${tag}>`;
}

/**
 * Lists whose items all open with a bold label ("**Domain:** pure logic") are marked so the label
 * can be laid out as its own column and scanned on its own.
 */
function renderList(tag: 'ul' | 'ol', lines: string[]): string {
  const items = lines.map(renderItem);
  const labelled = items.map((item) => LABELLED_ITEM.exec(item));
  const isLabelled =
    items.length >= MIN_LABELLED_ITEMS &&
    labelled.every(
      (match) => match?.[2] && (LABEL_END.test(match[1]) || TEXT_SEPARATOR.test(match[2])),
    );
  if (!isLabelled) return wrapList(tag, items);
  const rows = labelled.map((match) => {
    const label = match![1].replace(LABEL_END, '');
    const text = capitalize(match![2].replace(TEXT_SEPARATOR, ''));
    return `<li><strong>${label}</strong> <div>${text}</div></li>`;
  });
  return `<${tag} class="md-labelled">${rows.join('')}</${tag}>`;
}

/** Consecutive lines such as "**Backend:** NestJS" are a labelled list written without bullets. */
function isLabelledParagraph(lines: string[]): boolean {
  return lines.length >= MIN_LABELLED_ITEMS && lines.every((line) => LABELLED_LINE.test(line));
}

/**
 * Renders the small Markdown subset used by CMS content sections: paragraphs, **bold**, *emphasis*,
 * `code`, bulleted and numbered lists, and indented or box-drawn diagrams. The source is escaped.
 */
export function renderMarkdown(source: string): string {
  // Some rows store line breaks as the two characters "\n".
  const text = source.replace(/\\n/g, '\n').replace(/\r\n/g, '\n');
  return parseBlocks(text)
    .map(({ type, lines }) => {
      if (type === 'ul' || type === 'ol') return renderList(type, lines);
      if (type === 'code') {
        return `<pre class="md-codeblock" tabindex="0"><code>${lines.map(renderInline).join('\n')}</code></pre>`;
      }
      if (isLabelledParagraph(lines)) return renderList('ul', lines);
      return `<p>${lines.map(renderInline).join('<br>')}</p>`;
    })
    .join('');
}
