import { describe, expect, it } from 'vitest';
import { Experience, Project, SkillUsage } from '@core/models';
import { SkillWithLevel } from '../services/portfolio-data.service';
import { buildSkillEvidence } from './build-skill-evidence.util';

const skill = (id: number, calculatedLevel: number) => ({ id, calculatedLevel }) as SkillWithLevel;
const usages = (...ids: number[]) => ids.map((skill_id) => ({ skill_id }) as SkillUsage);

const USAGES: Record<string, SkillUsage[]> = {
  'project-1': usages(1),
  'project-2': usages(1, 2),
  'project-10': usages(1, 3),
  'project-11': usages(3),
  'experience-1': usages(1, 2),
};

const evidence = buildSkillEvidence({
  skills: [skill(3, 3), skill(2, 5), skill(1, 4)],
  projects: [{ id: 1 }, { id: 2 }] as Project[],
  experiences: [{ id: 1, end_date: null }] as Experience[],
  subProjectsOf: (id) => (id === 1 ? ([{ id: 10 }, { id: 11 }] as Project[]) : []),
  usagesOf: (type, id) => USAGES[`${type}-${id}`] ?? [],
});

describe('buildSkillEvidence', () => {
  it('orders skills by how often they were used', () => {
    expect(evidence.map((item) => item.skill.id)).toEqual([1, 2, 3]);
  });

  it('grades by level and by number of uses', () => {
    expect(evidence.map((item) => item.strength)).toEqual(['core', 'strong', 'working']);
  });

  it('counts the parts of a project once, under the project', () => {
    expect(evidence[2].projects.map(({ id }) => id)).toEqual([1]);
  });

  it('knows which skills are in use today', () => {
    expect(evidence.map((item) => item.isCurrent)).toEqual([true, true, false]);
  });
});
