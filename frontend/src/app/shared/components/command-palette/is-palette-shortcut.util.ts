type ShortcutEvent = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat' | 'defaultPrevented'
>;

/**
 * Ctrl+K, or Cmd+K on Apple devices. Ctrl+K is left alone there because it deletes to the end of
 * the line in text fields.
 */
export function isPaletteShortcut(event: ShortcutEvent, isApple: boolean): boolean {
  if (event.defaultPrevented || event.repeat || event.altKey || event.shiftKey) return false;
  const hasModifier = isApple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  return hasModifier && event.key.toLowerCase() === 'k';
}
