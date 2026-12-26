import { Competition, Project } from '@core/models';

/** Stored values differ: some rows use the table name, `competitions`. */
const COMPETITION_SOURCE_TYPES: readonly string[] = ['competition', 'competitions'];

/** The competition a project was built for, or null when it is not linked to one. */
export function findProjectCompetition(
  project: Project,
  competitions: Competition[],
): Competition | null {
  if (!COMPETITION_SOURCE_TYPES.includes(project.source_type ?? '')) return null;
  return competitions.find((competition) => competition.id === project.source_id) ?? null;
}
