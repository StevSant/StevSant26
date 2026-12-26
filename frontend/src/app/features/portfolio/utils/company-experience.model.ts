import { Experience } from '@core/models';

/** Consecutive roles at one company, newest first. */
export interface CompanyExperience {
  company: string;
  logoUrl: string | null;
  roles: Experience[];
}
