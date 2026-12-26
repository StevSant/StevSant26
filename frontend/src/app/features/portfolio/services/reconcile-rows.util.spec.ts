import { describe, expect, it } from 'vitest';
import { reconcileRows } from './reconcile-rows.util';

describe('reconcileRows', () => {
  it('returns the same array when nothing changed', () => {
    const current = [{ id: 1, title: 'a' }];
    expect(reconcileRows(current, [{ id: 1, title: 'a' }])).toBe(current);
  });

  it('reuses unchanged rows and takes edited, added and reordered ones', () => {
    const current = [
      { id: 1, title: 'a' },
      { id: 2, title: 'b' },
    ];
    const merged = reconcileRows(current, [
      { id: 3, title: 'c' },
      { id: 2, title: 'edited' },
      { id: 1, title: 'a' },
    ]);
    expect(merged.map((row) => row.title)).toEqual(['c', 'edited', 'a']);
    expect(merged[2]).toBe(current[0]);
  });

  it('drops deleted rows', () => {
    expect(reconcileRows([{ id: 1 }, { id: 2 }], [{ id: 1 }])).toEqual([{ id: 1 }]);
  });
});
