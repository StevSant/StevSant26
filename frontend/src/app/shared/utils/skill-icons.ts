import { SKILL_ICON_FILES } from './skill-icon-files.constants';

const SKILL_ICON_BASE_PATH = '/assets/skill-icons';

/**
 * Path of the self-hosted single-colour glyph for a skill, or null when there is none.
 * Draw it with `app-skill-icon`, which gives it the theme's text colour: in a plain `<img>` it
 * would be black and disappear on dark themes.
 */
export function getSkillIconPath(skillName: string): string | null {
  const key = skillName.toLowerCase().trim();
  const file = Object.hasOwn(SKILL_ICON_FILES, key) ? SKILL_ICON_FILES[key] : null;
  return file ? `${SKILL_ICON_BASE_PATH}/${file}.svg` : null;
}
