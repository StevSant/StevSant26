/**
 * Merges refreshed rows into the current ones, reusing the existing object for each unchanged row
 * and the existing array when nothing changed, so a refresh only re-renders what was edited.
 */
export function reconcileRows<T extends { id: number | string }>(current: T[], next: T[]): T[] {
  const currentById = new Map(current.map((row) => [row.id, row]));
  const merged = next.map((row) => {
    const existing = currentById.get(row.id);
    return existing && JSON.stringify(existing) === JSON.stringify(row) ? existing : row;
  });
  const isUnchanged =
    merged.length === current.length && merged.every((row, index) => row === current[index]);
  return isUnchanged ? current : merged;
}
