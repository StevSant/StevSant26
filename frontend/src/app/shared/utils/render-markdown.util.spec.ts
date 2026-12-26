import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './render-markdown.util';

describe('renderMarkdown', () => {
  it('separates paragraphs at blank lines and keeps single line breaks', () => {
    expect(renderMarkdown('One\ntwo\n\nThree')).toBe('<p>One<br>two</p><p>Three</p>');
  });

  it('reads line breaks stored as the characters backslash and n', () => {
    expect(renderMarkdown('One\\n\\nTwo')).toBe('<p>One</p><p>Two</p>');
  });

  it('escapes HTML in the source', () => {
    expect(renderMarkdown('<img src=x onerror=alert(1)>')).not.toContain('<img');
  });

  it('keeps a list together across blank lines', () => {
    const html = renderMarkdown('1. First\n\n2. Second');
    expect(html).toBe('<ol class="md-list"><li>First</li><li>Second</li></ol>');
  });

  it('marks lists of labels with explanations', () => {
    const html = renderMarkdown('• **Domain:** pure logic\n• **API** — endpoints');
    expect(html).toContain('<ul class="md-labelled">');
    expect(html).toContain('<strong>Domain</strong> <div>Pure logic</div>');
    expect(html).toContain('<strong>API</strong> <div>Endpoints</div>');
  });

  it('treats consecutive labelled lines as a labelled list', () => {
    expect(renderMarkdown('**Backend:** NestJS\n**Data:** PostgreSQL')).toContain('md-labelled');
  });

  it('leaves sentences that only start in bold as a plain list', () => {
    const html = renderMarkdown('- **AWS** service integration\n- **CLI** tooling');
    expect(html).toContain('class="md-list"');
    expect(html).toContain('<strong>AWS</strong> service integration');
  });

  it('nests indented bullets under a numbered item', () => {
    expect(renderMarkdown('1. Run:\n   • Listen')).toBe(
      '<ol class="md-list"><li>Run:<ul class="md-list"><li>Listen</li></ul></li></ol>',
    );
  });

  it('preserves indented diagrams', () => {
    expect(renderMarkdown('    CLI\n        └── Domain')).toContain('    CLI\n        └── Domain');
  });
});
