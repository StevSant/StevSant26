/**
 * Scrolls an element into view, honouring the reader's reduced-motion preference.
 *
 * Used when paging a grid: the new items would otherwise appear above the
 * viewport, leaving the reader looking at the pagination controls instead of the
 * page they just asked for. No-op on the server or when the element is absent.
 */
export function scrollToElement(element: HTMLElement | null | undefined): void {
  if (!element || typeof window === 'undefined') return;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
}
