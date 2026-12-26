/** Items of one page (1-based). The last page takes whatever is left, see `countPages`. */
export function paginate<T>(items: T[], page: number, pageSize: number, totalPages: number): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, page >= totalPages ? undefined : start + pageSize);
}
