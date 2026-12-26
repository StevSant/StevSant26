import { describe, expect, it } from 'vitest';
import { isPaletteShortcut } from './is-palette-shortcut.util';

const press = (init: KeyboardEventInit) => new KeyboardEvent('keydown', { key: 'k', ...init });

describe('isPaletteShortcut', () => {
  it('uses Ctrl off Apple devices and Cmd on them', () => {
    expect(isPaletteShortcut(press({ ctrlKey: true }), false)).toBe(true);
    expect(isPaletteShortcut(press({ metaKey: true }), false)).toBe(false);
    expect(isPaletteShortcut(press({ metaKey: true }), true)).toBe(true);
    expect(isPaletteShortcut(press({ ctrlKey: true }), true)).toBe(false);
  });

  it('works with caps lock on', () => {
    expect(isPaletteShortcut(press({ key: 'K', ctrlKey: true }), false)).toBe(true);
  });

  it('ignores other combinations and held keys', () => {
    expect(isPaletteShortcut(press({}), false)).toBe(false);
    expect(isPaletteShortcut(press({ ctrlKey: true, shiftKey: true }), false)).toBe(false);
    expect(isPaletteShortcut(press({ ctrlKey: true, altKey: true }), false)).toBe(false);
    expect(isPaletteShortcut(press({ ctrlKey: true, repeat: true }), false)).toBe(false);
    expect(isPaletteShortcut(press({ key: 'j', ctrlKey: true }), false)).toBe(false);
  });
});
