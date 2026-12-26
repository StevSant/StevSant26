import { ContentSection } from '@core/models';

/** Content sections that share a key, shown under one heading. */
export interface ContentSectionGroup {
  /** Anchor id of the group's heading. */
  id: string;
  label: string;
  sections: ContentSection[];
}
