import { OUTCOME_SECTION_KEYS } from './outcome-section-keys.const';
import { PortfolioDataset } from './portfolio-dataset.model';

const ENTITY_TYPE_BY_ROUTE: Record<string, string> = {
  projects: 'project',
  experience: 'experience',
  competitions: 'competition',
  events: 'event',
};

/**
 * Drops what a prerendered page does not show before the dataset is embedded in its HTML: long-form
 * content sections (most of the payload) stay only on the detail page they belong to. The experience
 * list also keeps the outcome sections it takes its highlights from. The login page uses none of it.
 */
export function pruneDatasetForPath(
  dataset: PortfolioDataset,
  path: string,
): PortfolioDataset | null {
  if (/^\/login\/?$/.test(path)) return null;
  const [, route, id] = /^\/([^/]+)\/(\d+)\/?$/.exec(path) ?? [];
  const isExperienceList = /^\/experience\/?$/.test(path);
  const contentSections = dataset.contentSections.filter((section) =>
    isExperienceList
      ? section.entity_type === 'experience' &&
        OUTCOME_SECTION_KEYS.includes(section.section_key ?? '')
      : section.entity_type === ENTITY_TYPE_BY_ROUTE[route] && section.entity_id === Number(id),
  );
  const sectionIds = new Set(contentSections.map((section) => section.id));
  const images = dataset.images.filter(
    (image) =>
      (image.source_type as string) !== 'content_section' ||
      sectionIds.has(Number(image.source_id)),
  );
  return { ...dataset, contentSections, images };
}
