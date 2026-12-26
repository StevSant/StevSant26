import { describe, it, expect } from 'vitest';
import { getHeadlinePart } from './get-headline-part.util';

describe('getHeadlinePart', () => {
  it('drops the detail after the dash and the emojis', () => {
    expect(getHeadlinePart('1st place 🥇 – 2026 edition')).toBe('1st place');
    expect(getHeadlinePart('mesaYA - Restaurant Platform')).toBe('mesaYA');
  });

  it('keeps hyphenated words, digits and plain titles', () => {
    expect(getHeadlinePart('Top 6 full-stack')).toBe('Top 6 full-stack');
    expect(getHeadlinePart('')).toBe('');
  });
});
