/**
 * Number of pages for a list. A last page with fewer than `minLastPage` items is folded into the
 * one before it, so nobody pages forward to find a single item.
 */
export function countPages(totalItems: number, pageSize: number, minLastPage = 1): number {
  if (pageSize <= 0 || totalItems <= pageSize) return 1;
  const pages = Math.ceil(totalItems / pageSize);
  const lastPageItems = totalItems - (pages - 1) * pageSize;
  return lastPageItems < minLastPage ? pages - 1 : pages;
}
