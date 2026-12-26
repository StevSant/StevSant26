import { describe, expect, it } from 'vitest';
import { summarizeText } from './summarize-text.util';

describe('summarizeText', () => {
  it('collapses line breaks and keeps short text whole', () => {
    expect(summarizeText('one\n\n two ', 20)).toBe('one two');
  });

  it('cuts long text at a word boundary within the limit', () => {
    const summary = summarizeText('alpha beta, gamma delta', 14);
    expect(summary).toBe('alpha beta…');
    expect(summary.length).toBeLessThanOrEqual(14);
  });
});
