import { CommandPaletteItem } from './command-palette-item.model';
import { normalizeSearchText } from './normalize-search-text.util';

const SCORE = { exactLabel: 100, labelWord: 80, tagStart: 50, keywordWord: 40, anywhere: 15 };

/** Lifts the commands most visitors want: "github" is the profile before the GitHub skill. */
const SUGGESTED_BONUS = 30;

function startsAWord(text: string, term: string): boolean {
  return ` ${text.replace(/[^\p{L}\p{N}+#.]+/gu, ' ')}`.includes(` ${term}`);
}

function scoreTerm(item: CommandPaletteItem, term: string): number {
  const label = normalizeSearchText(item.label);
  if (label === term) return SCORE.exactLabel;
  if (startsAWord(label, term)) return SCORE.labelWord;

  if ((item.tags ?? []).some((tag) => normalizeSearchText(tag).startsWith(term))) {
    return SCORE.tagStart;
  }

  const hidden = [item.detail ?? '', item.command, ...(item.keywords ?? [])].map(
    normalizeSearchText,
  );
  if (hidden.some((text) => startsAWord(text, term))) return SCORE.keywordWord;

  // Two letters in the middle of a word are noise, not a match.
  if (term.length < 3) return 0;
  return [label, ...hidden].some((text) => text.includes(term)) ? SCORE.anywhere : 0;
}

/** Relevance of an item. Zero means no match: every term in the query has to match something. */
export function scoreCommandItem(item: CommandPaletteItem, query: string): number {
  let total = 0;
  for (const term of normalizeSearchText(query).split(' ').filter(Boolean)) {
    const score = scoreTerm(item, term);
    if (score === 0) return 0;
    total += score;
  }
  return total > 0 && item.suggested ? total + SUGGESTED_BONUS : total;
}
