import { describe, expect, it } from 'vitest';
import { countPages } from './count-pages.util';
import { paginate } from './paginate.util';

describe('countPages', () => {
  it('rounds up and never goes below one page', () => {
    expect(countPages(0, 6)).toBe(1);
    expect(countPages(6, 6)).toBe(1);
    expect(countPages(7, 6)).toBe(2);
  });

  it('folds a last page that would be too small into the one before it', () => {
    expect(countPages(7, 6, 2)).toBe(1);
    expect(countPages(8, 6, 2)).toBe(2);
    expect(countPages(13, 6, 2)).toBe(2);
  });
});

describe('paginate', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];

  it('shows every item on the last page, folded ones included', () => {
    expect(paginate(items, 1, 6, 1)).toEqual(items);
    expect(paginate(items, 2, 3, 2)).toEqual([4, 5, 6, 7]);
  });

  it('cuts earlier pages at the page size', () => {
    expect(paginate(items, 1, 6, 2)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
