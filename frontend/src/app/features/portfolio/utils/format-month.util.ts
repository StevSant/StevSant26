import { parseLocalDate } from '@shared/utils/parse-local-date.util';

/** A date as month and year in the reader's language, e.g. `Mar 2026`. */
export function formatMonth(value: string | null, lang: string): string {
  if (!value) return '';
  return parseLocalDate(value).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
    month: 'short',
    year: 'numeric',
  });
}
