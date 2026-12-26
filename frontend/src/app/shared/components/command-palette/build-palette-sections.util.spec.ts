import { describe, expect, it } from 'vitest';
import { buildPaletteSections } from './build-palette-sections.util';
import { CommandPaletteItem } from './command-palette-item.model';
import { PALETTE_MAX_RESULTS_PER_SECTION } from './command-palette.constants';
import { visibleTags } from './visible-tags.util';

function item(overrides: Partial<CommandPaletteItem>): CommandPaletteItem {
  return {
    id: 'id',
    group: 'pages',
    label: 'Label',
    icon: 'home',
    command: 'cd ~',
    run: () => undefined,
    ...overrides,
  };
}

const education = item({ id: 'education', label: 'Formación', keywords: ['education estudios'] });
const cv = item({
  id: 'cv',
  group: 'actions',
  label: 'Descargar CV',
  keywords: ['curriculum resume'],
  suggested: true,
});
const project = item({
  id: 'project',
  group: 'projects',
  label: 'Asistente legal',
  tags: ['Angular', 'FastAPI', 'Docker', 'Python'],
  keywords: ['Legal assistant'],
});
const skill = item({ id: 'skill', group: 'skills', label: 'Python' });
const items = [education, cv, project, skill];

function idsFor(query: string): string[] {
  return buildPaletteSections(items, query).flatMap((section) => section.items.map(({ id }) => id));
}

describe('buildPaletteSections', () => {
  it('lists only the suggested items before anything is typed', () => {
    expect(idsFor('')).toEqual(['cv']);
    expect(idsFor('   ')).toEqual(['cv']);
  });

  it.each(['formacion', 'FORMACIÓN', 'Formación', 'formacio\u0301n'])(
    'ignores accents and case: %s',
    (query) => expect(idsFor(query)).toEqual(['education']),
  );

  it('matches the wording of the other language', () => {
    expect(idsFor('education')).toEqual(['education']);
    expect(idsFor('resume')).toEqual(['cv']);
    expect(idsFor('legal assistant')).toEqual(['project']);
  });

  it('puts a match in the label before a match in a tag', () => {
    expect(idsFor('python')).toEqual(['skill', 'project']);
  });

  it('puts a suggested command before an exact match', () => {
    const profile = item({
      id: 'profile',
      group: 'actions',
      label: 'Abrir GitHub',
      suggested: true,
    });
    const github = item({ id: 'github', group: 'skills', label: 'GitHub' });
    const [first] = buildPaletteSections([github, profile], 'github');
    expect(first.items[0].id).toBe('profile');
  });

  it('requires every term to match', () => {
    expect(idsFor('legal python')).toEqual(['project']);
    expect(idsFor('legal kotlin')).toEqual([]);
  });

  it('does not match short terms in the middle of a word', () => {
    expect(idsFor('yt')).toEqual([]);
    expect(idsFor('ytho')).toEqual(['skill']);
  });

  it('caps each section', () => {
    const many = Array.from({ length: 30 }, (_, i) => item({ id: `${i}`, label: `Skill ${i}` }));
    expect(buildPaletteSections(many, 'skill')[0].items).toHaveLength(
      PALETTE_MAX_RESULTS_PER_SECTION,
    );
  });
});

describe('visibleTags', () => {
  it('shows the matched tag first even when it is far down the list', () => {
    expect(visibleTags(project, 'pyth')).toEqual(['Python', 'Angular', 'FastAPI']);
    expect(visibleTags(project, '')).toEqual(['Angular', 'FastAPI', 'Docker']);
  });
});
