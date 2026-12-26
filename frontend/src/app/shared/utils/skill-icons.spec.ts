import { describe, expect, it } from 'vitest';
import { getSkillIconPath } from './skill-icons';

describe('getSkillIconPath', () => {
  it('finds a self-hosted glyph whatever the case or surrounding spaces', () => {
    expect(getSkillIconPath(' TypeScript ')).toBe('/assets/skill-icons/typescript.svg');
  });

  it('gives a skill the same glyph in both languages', () => {
    expect(getSkillIconPath('Arquitectura Limpia')).toBe(getSkillIconPath('Clean Architecture'));
  });

  it('returns null for unknown skills and object prototype names', () => {
    expect(getSkillIconPath('Unknown skill')).toBeNull();
    expect(getSkillIconPath('constructor')).toBeNull();
  });
});
