import { SkillUsage } from '@core/models';

/**
 * One list of skills for a project made of several parts, without repeats. Skills used in more
 * parts come first, then those used at a higher level.
 */
export function mergeSkillUsages(groups: SkillUsage[][]): SkillUsage[] {
  const used = groups.filter((group) => group.length > 0);
  if (used.length <= 1) return used[0] ?? [];

  const bySkill = new Map<number, { usage: SkillUsage; count: number }>();
  for (const usage of used.flat()) {
    const seen = bySkill.get(usage.skill_id);
    const isStronger = (usage.level ?? 0) > (seen?.usage.level ?? 0);
    bySkill.set(usage.skill_id, {
      usage: !seen || isStronger ? usage : seen.usage,
      count: (seen?.count ?? 0) + 1,
    });
  }
  return [...bySkill.values()]
    .sort((a, b) => b.count - a.count || (b.usage.level ?? 0) - (a.usage.level ?? 0))
    .map(({ usage }) => usage);
}
