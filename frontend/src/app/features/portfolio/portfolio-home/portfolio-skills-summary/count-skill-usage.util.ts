import { SkillUsage } from '@core/models';
import { SkillEvidence } from './skill-evidence.model';

/**
 * Counts in how many groups each skill appears, most used first. A group is one role, or one
 * project together with its sub-projects, so a skill repeated inside a group counts once.
 */
export function countSkillUsage(
  usageGroups: SkillUsage[][],
  nameOf: (usage: SkillUsage) => string,
): SkillEvidence[] {
  const evidence = new Map<number, SkillEvidence>();
  for (const usages of usageGroups) {
    const usageBySkill = new Map(usages.map((usage) => [usage.skill_id, usage]));
    for (const [id, usage] of usageBySkill) {
      const name = nameOf(usage);
      if (!name) continue;
      evidence.set(id, { id, name, count: (evidence.get(id)?.count ?? 0) + 1 });
    }
  }
  return [...evidence.values()].sort((a, b) => b.count - a.count);
}
