import {
  Competition,
  ContentSection,
  Document,
  Education,
  Event,
  Experience,
  Image,
  Profile,
  Project,
  Skill,
  SkillCategory,
  SkillUsage,
} from '@core/models';

/**
 * Every public row the portfolio renders, exactly as fetched. Kept free of derived values so it can
 * be serialised into prerendered HTML and compared cheaply with a later refresh.
 */
export interface PortfolioDataset {
  profiles: Profile[];
  projects: Project[];
  experiences: Experience[];
  educations: Education[];
  competitions: Competition[];
  events: Event[];
  skills: (Skill & { category?: SkillCategory | null })[];
  /** Includes archived rows: they still count towards a skill's level. */
  skillUsages: SkillUsage[];
  images: Image[];
  contentSections: ContentSection[];
  documents: Document[];
}
