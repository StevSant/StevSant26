import { describe, expect, it } from 'vitest';
import { parseLocalDate } from './parse-local-date.util';

describe('parseLocalDate', () => {
  it('keeps the calendar month of a date-only string regardless of timezone offset', () => {
    // Arrange
    const startDate = '2026-06-01';

    // Act
    const parsed = parseLocalDate(startDate);

    // Assert
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(5);
    expect(parsed.getDate()).toBe(1);
  });

  it('keeps the calendar year of a January 1st date-only string', () => {
    // Arrange
    const startDate = '2025-01-01';

    // Act
    const parsed = parseLocalDate(startDate);

    // Assert
    expect(parsed.getFullYear()).toBe(2025);
    expect(parsed.getMonth()).toBe(0);
  });

  it('falls back to native parsing for values that are not date-only', () => {
    // Arrange
    const timestamp = '2026-06-01T15:30:00Z';

    // Act
    const parsed = parseLocalDate(timestamp);

    // Assert
    expect(parsed.getTime()).toBe(new Date(timestamp).getTime());
  });
});
