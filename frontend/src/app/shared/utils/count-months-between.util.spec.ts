import { describe, expect, it } from 'vitest';
import { countMonthsBetween } from './count-months-between.util';

describe('countMonthsBetween', () => {
  it('counts a Mar 1 to May 29 span as 3 months', () => {
    // Arrange
    const start = new Date(2026, 2, 1);
    const end = new Date(2026, 4, 29);

    // Act
    const months = countMonthsBetween(start, end);

    // Assert
    expect(months).toBe(3);
  });

  it('does not round up when the leftover days are under half a month', () => {
    // Arrange
    const start = new Date(2026, 5, 1);
    const end = new Date(2026, 6, 8);

    // Act
    const months = countMonthsBetween(start, end);

    // Assert
    expect(months).toBe(1);
  });

  it('counts whole years as twelve months each', () => {
    // Arrange
    const start = new Date(2023, 8, 15);
    const end = new Date(2025, 8, 15);

    // Act
    const months = countMonthsBetween(start, end);

    // Assert
    expect(months).toBe(24);
  });

  it('returns zero for the same day', () => {
    // Arrange
    const date = new Date(2026, 5, 1);

    // Act
    const months = countMonthsBetween(date, date);

    // Assert
    expect(months).toBe(0);
  });
});
