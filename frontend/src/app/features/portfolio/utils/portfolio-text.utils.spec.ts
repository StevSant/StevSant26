import { describe, expect, it } from 'vitest';
import { Competition, ContentSection, Project, SkillUsage } from '@core/models';
import {
  extractBoldLeads,
  findProjectCompetition,
  groupContentSections,
  mergeSkillUsages,
  nextItem,
  projectDemoLabelKey,
  projectUrlLabelKey,
  splitLede,
} from '.';

describe('splitLede', () => {
  it('separates the first sentence', () => {
    const lede = 'A platform that turns many job boards into one list.';
    expect(splitLede(`${lede} It ingests postings.`)).toEqual({
      lede,
      rest: 'It ingests postings.',
    });
  });

  it('does not stop at a very short opening or inside a version number', () => {
    const text = 'New app. It runs on Angular 21.1 and serves restaurants. More later.';
    expect(splitLede(text).lede).toBe('New app. It runs on Angular 21.1 and serves restaurants.');
  });
});

describe('extractBoldLeads', () => {
  it('takes titles and skips sentences that merely start in bold', () => {
    const body =
      '• **Horizontal scaling.** From one\\n• **AWS** integration\\n• **Cost:** measured';
    expect(extractBoldLeads(body)).toEqual(['Horizontal scaling', 'Cost']);
  });
});

describe('findProjectCompetition', () => {
  const competitions = [{ id: 2 }] as Competition[];
  const project = (source_type: string, source_id: number) =>
    ({ source_type, source_id }) as unknown as Project;

  it('accepts both spellings of the source type', () => {
    expect(findProjectCompetition(project('competition', 2), competitions)?.id).toBe(2);
    expect(findProjectCompetition(project('competitions', 2), competitions)?.id).toBe(2);
  });

  it('ignores other sources and missing competitions', () => {
    expect(findProjectCompetition(project('experience', 2), competitions)).toBeNull();
    expect(findProjectCompetition(project('competition', 9), competitions)).toBeNull();
  });
});

describe('groupContentSections', () => {
  it('groups by key in order, with anchor ids', () => {
    const sections = [
      { id: 1, section_key: 'overview' },
      { id: 2, section_key: 'how_it_works' },
      { id: 3, section_key: 'overview' },
    ] as ContentSection[];
    const groups = groupContentSections(sections, (key) => key);
    expect(groups.map(({ id }) => id)).toEqual(['section-overview', 'section-how-it-works']);
    expect(groups[0].sections.map(({ id }) => id)).toEqual([1, 3]);
  });
});

describe('mergeSkillUsages', () => {
  it('drops repeats and puts skills shared by more parts first', () => {
    const usage = (skill_id: number, level: number) => ({ skill_id, level }) as SkillUsage;
    const merged = mergeSkillUsages([[usage(1, 5), usage(2, 2)], [usage(2, 4)]]);
    expect(merged.map(({ skill_id, level }) => [skill_id, level])).toEqual([
      [2, 4],
      [1, 5],
    ]);
  });
});

describe('nextItem', () => {
  const items = [{ id: 1 }, { id: 2 }];

  it('wraps around and is null when there is nothing else', () => {
    expect(nextItem(items, 1)?.id).toBe(2);
    expect(nextItem(items, 2)?.id).toBe(1);
    expect(nextItem([{ id: 1 }], 1)).toBeNull();
  });
});

describe('project link labels', () => {
  it('names what the link opens', () => {
    expect(projectUrlLabelKey('https://github.com/a/b')).toBe('portfolio.links.code');
    expect(projectUrlLabelKey('https://example.com')).toBe('portfolio.links.site');
    expect(projectDemoLabelKey('https://youtu.be/x')).toBe('portfolio.links.video');
    expect(projectDemoLabelKey('https://demo.example.com')).toBe('portfolio.links.demo');
  });
});
