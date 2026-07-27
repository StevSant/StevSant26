const DAYS_PER_MONTH = 30;

/**
 * Months between two dates, rounded to the nearest month.
 *
 * Comparing month indices alone discards the leftover days, so a Mar 1 → May 29
 * span reads as 2 months instead of 3. Rounding the leftover days keeps the
 * duration badges aligned with the month-granularity dates shown next to them.
 */
export function countMonthsBetween(start: Date, end: Date): number {
  const wholeMonths =
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  const leftoverDays = end.getDate() - start.getDate();
  return wholeMonths + Math.round(leftoverDays / DAYS_PER_MONTH);
}
