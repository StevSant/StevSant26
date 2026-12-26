import { describe, it, expect } from 'vitest';
import { SkillUsage } from '@core/models';
import { countSkillUsage } from './count-skill-usage.util';

const usage = (skill_id: number) => ({ skill_id }) as SkillUsage;
const nameOf = ({ skill_id }: SkillUsage) => (skill_id === 9 ? '' : `Skill ${skill_id}`);

describe('countSkillUsage', () => {
  it('counts a skill once per group and sorts by use', () => {
    const groups = [[usage(1), usage(2), usage(2)], [usage(2)]];
    expect(countSkillUsage(groups, nameOf)).toEqual([
      { id: 2, name: 'Skill 2', count: 2 },
      { id: 1, name: 'Skill 1', count: 1 },
    ]);
  });

  it('skips skills without a name', () => {
    expect(countSkillUsage([[usage(9)]], nameOf)).toEqual([]);
  });
});
