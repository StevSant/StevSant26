import { Experience } from '@core/models';
import { parseLocalDate } from '@shared/utils/parse-local-date.util';
import { CompanyExperience } from './company-experience.model';

function startTime(experience: Experience): number {
  return experience.start_date ? parseLocalDate(experience.start_date).getTime() : 0;
}

/**
 * Groups roles by company, newest first, so the current job leads and a promotion inside one
 * company reads as a progression. Companies are ordered by their most recent role.
 */
export function groupExperiencesByCompany(experiences: Experience[]): CompanyExperience[] {
  const newestFirst = [...experiences].sort((a, b) => startTime(b) - startTime(a));
  const rolesByCompany = new Map<string, Experience[]>();
  for (const experience of newestFirst) {
    const roles = rolesByCompany.get(experience.company) ?? [];
    rolesByCompany.set(experience.company, [...roles, experience]);
  }
  return [...rolesByCompany].map(([company, roles]) => ({
    company,
    logoUrl: roles.find((role) => role.company_image_url)?.company_image_url ?? null,
    roles,
  }));
}
