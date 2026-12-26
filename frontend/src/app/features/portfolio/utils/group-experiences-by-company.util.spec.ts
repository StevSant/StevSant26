import { describe, expect, it } from 'vitest';
import { Experience } from '@core/models';
import { groupExperiencesByCompany } from './group-experiences-by-company.util';

const role = (id: number, company: string, start_date: string | null): Experience =>
  ({ id, company, start_date, end_date: null, company_image_url: null }) as unknown as Experience;

describe('groupExperiencesByCompany', () => {
  it('puts the company with the most recent role first, and its newest role on top', () => {
    const groups = groupExperiencesByCompany([
      role(1, 'Club', '2025-02-01'),
      role(2, 'Personal', '2023-09-01'),
      role(3, 'Patrimore', '2026-03-01'),
      role(4, 'Patrimore', '2026-06-01'),
    ]);

    expect(groups.map((group) => group.company)).toEqual(['Patrimore', 'Club', 'Personal']);
    expect(groups[0].roles.map(({ id }) => id)).toEqual([4, 3]);
  });

  it('leaves roles without a start date last', () => {
    const groups = groupExperiencesByCompany([role(1, 'A', null), role(2, 'B', '2020-01-01')]);
    expect(groups.map((group) => group.company)).toEqual(['B', 'A']);
  });
});
