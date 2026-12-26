import { CommandPaletteItem } from './command-palette-item.model';
import { CommandPaletteSection } from './command-palette-section.model';
import { PALETTE_MAX_RESULTS_PER_SECTION } from './command-palette.constants';
import { normalizeSearchText } from './normalize-search-text.util';
import { scoreCommandItem } from './score-command-item.util';

function groupItems(items: readonly CommandPaletteItem[]): CommandPaletteSection[] {
  const sections: CommandPaletteSection[] = [];
  for (const item of items) {
    const section = sections.find(({ group }) => group === item.group);
    if (section) section.items.push(item);
    else sections.push({ group: item.group, items: [item] });
  }
  return sections;
}

/**
 * Groups what the palette should list. With no query that is the suggested items in their given
 * order; otherwise it is the matches, best first, with sections ordered by their best match.
 */
export function buildPaletteSections(
  items: readonly CommandPaletteItem[],
  query: string,
): CommandPaletteSection[] {
  if (!normalizeSearchText(query)) return groupItems(items.filter((item) => item.suggested));

  const matches = items
    .map((item) => ({ item, score: scoreCommandItem(item, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);

  return groupItems(matches).map(({ group, items: found }) => ({
    group,
    items: found.slice(0, PALETTE_MAX_RESULTS_PER_SECTION),
  }));
}
