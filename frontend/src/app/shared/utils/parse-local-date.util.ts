/**
 * Parses a Supabase `date` column value (`YYYY-MM-DD`) as a local date.
 *
 * `new Date('2026-03-01')` is parsed as UTC midnight, so in negative UTC offsets
 * it lands on the previous day — and, for the 1st of a month, on the previous
 * month, making timelines render one month early. Values that are not date-only
 * (timestamps) keep the native parsing.
 */
export function parseLocalDate(value: string): Date {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!dateOnly) return new Date(value);
  const [, year, month, day] = dateOnly;
  return new Date(Number(year), Number(month) - 1, Number(day));
}
