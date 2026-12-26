import { describe, it, expect } from 'vitest';
import { formatLocation } from './format-location.util';

describe('formatLocation', () => {
  it('names the country in the given language', () => {
    expect(formatLocation('Quito', 'ec', 'en')).toBe('Quito, Ecuador');
    expect(formatLocation('Berlin', 'DE', 'es')).toBe('Berlin, Alemania');
  });

  it('leaves out what is missing and keeps invalid codes as typed', () => {
    expect(formatLocation('Quito', null, 'en')).toBe('Quito');
    expect(formatLocation(null, null, 'en')).toBe('');
    expect(formatLocation('Quito', 'nope', 'en')).toBe('Quito, NOPE');
  });
});
