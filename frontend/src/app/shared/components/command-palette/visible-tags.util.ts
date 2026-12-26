import { CommandPaletteItem } from './command-palette-item.model';
import { PALETTE_MAX_VISIBLE_TAGS } from './command-palette.constants';
import { normalizeSearchText } from './normalize-search-text.util';

/** Picks the tags to show, matched ones first, so it is clear why a result is listed. */
export function visibleTags(item: CommandPaletteItem, query: string): string[] {
  const tags = item.tags ?? [];
  const terms = normalizeSearchText(query).split(' ').filter(Boolean);
  const isMatched = (tag: string) =>
    terms.some((term) => normalizeSearchText(tag).startsWith(term));

  return [...tags.filter(isMatched), ...tags.filter((tag) => !isMatched(tag))].slice(
    0,
    PALETTE_MAX_VISIBLE_TAGS,
  );
}
