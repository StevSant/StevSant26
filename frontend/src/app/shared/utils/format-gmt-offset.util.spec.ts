import { describe, it, expect } from 'vitest';
import { formatGmtOffset } from './format-gmt-offset.util';

describe('formatGmtOffset', () => {
  it('returns the offset of a time zone', () => {
    expect(formatGmtOffset('America/Guayaquil')).toBe('GMT-5');
  });

  it('returns an empty string for missing or invalid zones', () => {
    expect(formatGmtOffset(null)).toBe('');
    expect(formatGmtOffset('Nowhere/Land')).toBe('');
  });
});
