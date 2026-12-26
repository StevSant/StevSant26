import { parseLocalDate } from '@shared/utils/parse-local-date.util';
import { CareerTrace } from './career-trace.model';
import { TraceGroup } from './trace-group.model';

const PERCENT = 100;

/**
 * Places dated entries on an axis that runs from January of the earliest year to `now`.
 * Undated and future entries are left out, and so are rows with nothing to show.
 */
export function buildCareerTrace(groups: TraceGroup[], now: Date): CareerTrace {
  const nowTime = now.getTime();
  const timeOf = (date: string) => parseLocalDate(date).getTime();
  const hasStarted = (date: string | null): date is string => !!date && timeOf(date) <= nowTime;

  const starts = groups.flatMap((group) =>
    group.entries.map((entry) => entry.startDate).filter(hasStarted),
  );
  if (starts.length === 0) return { rows: [], years: [] };

  const firstYear = new Date(Math.min(...starts.map(timeOf))).getFullYear();
  const axisStart = new Date(firstYear, 0, 1).getTime();
  const toPercent = (time: number) =>
    ((Math.min(time, nowTime) - axisStart) / Math.max(1, nowTime - axisStart)) * PERCENT;

  const rows = groups
    .map(({ entries, ...group }) => ({
      ...group,
      spans: entries.flatMap((entry) => {
        if (!hasStarted(entry.startDate)) return [];
        const start = toPercent(timeOf(entry.startDate));
        const end = entry.endDate ? toPercent(timeOf(entry.endDate)) : PERCENT;
        return [{ ...entry, start, size: entry.isMoment ? 0 : Math.max(0, end - start) }];
      }),
    }))
    .filter((row) => row.spans.length > 0);

  const years = Array.from({ length: now.getFullYear() - firstYear + 1 }, (_, index) => ({
    label: firstYear + index,
    start: toPercent(new Date(firstYear + index, 0, 1).getTime()),
  }));

  return { rows, years };
}
