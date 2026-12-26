import { Experience, Project } from '@core/models';
import { SkillWithLevel } from '../services/portfolio-data.service';
import { SkillStrength } from './skill-strength.type';

/** Where a skill was actually used. Parts of a project count once, under the parent project. */
export interface SkillEvidence {
  skill: SkillWithLevel;
  strength: SkillStrength;
  projects: Project[];
  roles: Experience[];
  /** Used in a role that has not ended. */
  isCurrent: boolean;
}
