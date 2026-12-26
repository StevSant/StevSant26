/** The item after the given one, wrapping to the first. Null when there is nothing else to show. */
export function nextItem<T extends { id: number }>(items: T[], currentId: number): T | null {
  const others = items.filter((item) => item.id !== currentId);
  if (others.length === 0) return null;
  const index = items.findIndex((item) => item.id === currentId);
  return items[(index + 1) % items.length];
}
