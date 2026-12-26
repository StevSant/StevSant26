/** Offset of an IANA time zone, e.g. "America/Guayaquil" → "GMT-5". Empty when unknown. */
export function formatGmtOffset(timeZone: string | null | undefined): string {
  if (!timeZone) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date());
    return parts.find((part) => part.type === 'timeZoneName')?.value ?? '';
  } catch {
    return ''; // The time zone is typed by hand in the dashboard and may not be a valid one.
  }
}
