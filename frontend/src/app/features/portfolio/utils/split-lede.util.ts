const MIN_LEDE_LENGTH = 40;
const SENTENCE_END = /[.!?](?=\s+[A-ZÁÉÍÓÚÑ¿¡])/g;

/**
 * Separates a description's opening sentence, short enough to sit under a page title, from the
 * rest of the text. Very short openings are kept together with the sentence that follows.
 */
export function splitLede(text: string): { lede: string; rest: string } {
  const trimmed = text.trim();
  for (const match of trimmed.matchAll(SENTENCE_END)) {
    const end = match.index + 1;
    if (end >= MIN_LEDE_LENGTH) {
      return { lede: trimmed.slice(0, end), rest: trimmed.slice(end).trim() };
    }
  }
  return { lede: trimmed, rest: '' };
}
