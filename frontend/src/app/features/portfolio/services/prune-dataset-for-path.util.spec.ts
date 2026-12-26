import { describe, expect, it } from 'vitest';
import { EMPTY_PORTFOLIO_DATASET } from './empty-portfolio-dataset.const';
import { PortfolioDataset } from './portfolio-dataset.model';
import { pruneDatasetForPath } from './prune-dataset-for-path.util';

const DATASET = {
  ...EMPTY_PORTFOLIO_DATASET,
  contentSections: [
    { id: 100, entity_type: 'project', entity_id: 1 },
    { id: 200, entity_type: 'experience', entity_id: 1, section_key: 'overview' },
    { id: 201, entity_type: 'experience', entity_id: 1, section_key: 'impact' },
    { id: 202, entity_type: 'project', entity_id: 2, section_key: 'results' },
  ],
  images: [
    { id: 1, source_type: 'project', source_id: 9 },
    { id: 2, source_type: 'content_section', source_id: 100 },
    { id: 3, source_type: 'content_section', source_id: 200 },
  ],
} as unknown as PortfolioDataset;

describe('pruneDatasetForPath', () => {
  it('keeps only the content sections of the item on a detail page, with their images', () => {
    const pruned = pruneDatasetForPath(DATASET, '/projects/1');
    expect(pruned?.contentSections.map((section) => section.id)).toEqual([100]);
    expect(pruned?.images.map((image) => image.id)).toEqual([1, 2]);
  });

  it('keeps only the outcome sections of experiences on the experience list', () => {
    const pruned = pruneDatasetForPath(DATASET, '/experience');
    expect(pruned?.contentSections.map((section) => section.id)).toEqual([201]);
  });

  it('drops every content section on other pages', () => {
    const pruned = pruneDatasetForPath(DATASET, '/projects');
    expect(pruned?.contentSections).toEqual([]);
    expect(pruned?.images.map((image) => image.id)).toEqual([1]);
  });

  it('embeds nothing in the login page', () => {
    expect(pruneDatasetForPath(DATASET, '/login')).toBeNull();
  });
});
