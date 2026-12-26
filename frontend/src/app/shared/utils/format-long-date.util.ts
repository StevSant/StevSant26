import { parseLocalDate } from './parse-local-date.util';

/** A date in full in the reader's language, e.g. `June 15, 2026`. */
export function formatLongDate(value: string | null, lang: string): string {
  if (!value) return '';
  return parseLocalDate(value).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
    dateStyle: 'long',
  });
}
