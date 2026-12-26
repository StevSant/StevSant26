import { ContentSection } from '@core/models';
import { ContentSectionGroup } from './content-section-group.model';

const DEFAULT_KEY = 'custom';

/**
 * Groups an entity's content sections by key, keeping their order.
 * @param labelOf names a group from its key and first section
 */
export function groupContentSections(
  sections: ContentSection[],
  labelOf: (key: string, sections: ContentSection[]) => string,
): ContentSectionGroup[] {
  const byKey = new Map<string, ContentSection[]>();
  for (const section of sections) {
    const key = section.section_key || DEFAULT_KEY;
    byKey.set(key, [...(byKey.get(key) ?? []), section]);
  }
  return [...byKey].map(([key, grouped]) => ({
    id: `section-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    label: labelOf(key, grouped),
    sections: grouped,
  }));
}
