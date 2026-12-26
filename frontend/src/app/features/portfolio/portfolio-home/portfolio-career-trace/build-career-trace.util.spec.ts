import { describe, expect, it } from 'vitest';
import { buildCareerTrace } from './build-career-trace.util';
import { TraceEntry } from './trace-entry.model';

const NOW = new Date(2026, 0, 1);

function entry(overrides: Partial<TraceEntry>): TraceEntry {
  return {
    key: 'a',
    kind: 'work',
    label: 'Role',
    period: '',
    link: [],
    startDate: '2024-01-01',
    endDate: null,
    ...overrides,
  };
}

function group(...entries: TraceEntry[]) {
  return { icon: 'briefcase' as const, label: 'Row', detail: '', entries };
}

describe('buildCareerTrace', () => {
  it('places entries between January of the first year and now', () => {
    const trace = buildCareerTrace(
      [
        group(entry({ startDate: '2024-03-10' })),
        group(entry({ startDate: '2025-01-01', endDate: '2025-07-02' })),
      ],
      NOW,
    );

    const [first, second] = trace.rows.map((row) => row.spans[0]);
    expect(first.start + first.size).toBeCloseTo(100);
    expect(second.start).toBeCloseTo(50, 0);
    expect(second.size).toBeCloseTo(25, 0);
  });

  it('labels every year, the current one included', () => {
    const { years } = buildCareerTrace([group(entry({}))], new Date(2026, 5, 1));

    expect(years.map((year) => year.label)).toEqual([2024, 2025, 2026]);
    expect(years[0].start).toBe(0);
  });

  it('gives a moment no length', () => {
    const trace = buildCareerTrace([group(entry({ isMoment: true }))], NOW);

    expect(trace.rows[0].spans[0].size).toBe(0);
  });

  it('leaves out undated and future entries, and rows left empty', () => {
    const trace = buildCareerTrace(
      [
        group(entry({ startDate: null }), entry({ startDate: '2030-01-01' })),
        group(entry({ key: 'kept' })),
      ],
      NOW,
    );

    expect(trace.rows.map((row) => row.spans.map((span) => span.key))).toEqual([['kept']]);
  });

  it('is empty when nothing has a date', () => {
    expect(buildCareerTrace([group(entry({ startDate: null }))], NOW)).toEqual({
      rows: [],
      years: [],
    });
  });
});
