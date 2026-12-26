import { Experience, Project, SkillUsage, SourceType } from '@core/models';
import { SkillWithLevel } from '../services/portfolio-data.service';
import { SkillEvidence } from './skill-evidence.model';
import { ADVANCED_SKILL_LEVEL, CORE_SKILL_MIN_USES } from './skill-strength.constants';
import { SkillStrength } from './skill-strength.type';

interface SkillEvidenceSources {
  skills: SkillWithLevel[];
  /** Top-level projects only. */
  projects: Project[];
  experiences: Experience[];
  subProjectsOf: (projectId: number) => Project[];
  usagesOf: (type: SourceType, id: number) => SkillUsage[];
}

function strengthOf(level: number, uses: number): SkillStrength {
  if (level < ADVANCED_SKILL_LEVEL) return 'working';
  return uses >= CORE_SKILL_MIN_USES ? 'core' : 'strong';
}

/** Links each skill to the projects and roles that used it, most used first. */
export function buildSkillEvidence(sources: SkillEvidenceSources): SkillEvidence[] {
  const skillIdsOf = (type: SourceType, id: number) =>
    sources.usagesOf(type, id).map((usage) => usage.skill_id);

  const projectSkills = sources.projects.map((project) => ({
    project,
    skillIds: new Set([
      ...skillIdsOf('project', project.id),
      ...sources.subProjectsOf(project.id).flatMap((part) => skillIdsOf('project', part.id)),
    ]),
  }));
  const roleSkills = sources.experiences.map((role) => ({
    role,
    skillIds: new Set(skillIdsOf('experience', role.id)),
  }));

  return sources.skills
    .map((skill): SkillEvidence => {
      const projects = projectSkills
        .filter(({ skillIds }) => skillIds.has(skill.id))
        .map(({ project }) => project);
      const roles = roleSkills
        .filter(({ skillIds }) => skillIds.has(skill.id))
        .map(({ role }) => role);
      return {
        skill,
        projects,
        roles,
        strength: strengthOf(skill.calculatedLevel, projects.length + roles.length),
        isCurrent: roles.some((role) => !role.end_date),
      };
    })
    .sort(
      (a, b) =>
        b.projects.length + b.roles.length - (a.projects.length + a.roles.length) ||
        b.skill.calculatedLevel - a.skill.calculatedLevel,
    );
}
