import { WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TranslateService } from '@core/services/translate.service';
import { CommandPaletteComponent } from './command-palette.component';
import { CommandPaletteItem } from './command-palette-item.model';

const LABELS = ['Alpha', 'Beta', 'Gamma'];

describe('CommandPaletteComponent', () => {
  let fixture: ComponentFixture<CommandPaletteComponent>;
  let isOpen: WritableSignal<boolean>;
  let runs: Mock<() => void>[];

  const dialog = () => fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
  const input = () => fixture.nativeElement.querySelector('input') as HTMLInputElement;
  const selected = () =>
    fixture.nativeElement.querySelector('[aria-selected="true"] .palette__label')?.textContent;

  function press(key: string, target: HTMLElement = input(), init: KeyboardEventInit = {}): void {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    );
    fixture.detectChanges();
  }

  function type(text: string): void {
    input().value = text;
    input().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    // jsdom has neither modal dialogs, media queries nor scrolling.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));

    TestBed.configureTestingModule({
      imports: [CommandPaletteComponent],
      providers: [
        {
          provide: TranslateService,
          useValue: {
            version: () => 0,
            instant: (key: string, params?: { count?: number }) =>
              params?.count === undefined ? key : `${key}:${params.count}`,
          },
        },
      ],
    });
    runs = LABELS.map(() => vi.fn<() => void>());
    fixture = TestBed.createComponent(CommandPaletteComponent);
    fixture.componentRef.setInput(
      'items',
      LABELS.map((label, index): CommandPaletteItem => ({
        id: label,
        group: index < 2 ? 'pages' : 'skills',
        label,
        icon: 'home',
        command: `cd ${label}`,
        suggested: true,
        run: runs[index],
      })),
    );
    isOpen = signal(true);
    fixture.componentRef.setInput('isOpen', isOpen);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.nativeElement.remove();
    vi.unstubAllGlobals();
  });

  it('opens with focus in the input and the first item active', () => {
    expect(dialog().open).toBe(true);
    expect(document.activeElement).toBe(input());
    expect(selected()).toBe('Alpha');
    expect(input().getAttribute('aria-activedescendant')).toBe('palette-option-Alpha');
  });

  it('moves through the sections with the arrows and wraps at both ends', () => {
    press('ArrowDown');
    press('ArrowDown');
    expect(selected()).toBe('Gamma');
    expect(input().getAttribute('aria-activedescendant')).toBe('palette-option-Gamma');
    press('ArrowDown');
    expect(selected()).toBe('Alpha');
    press('ArrowUp');
    expect(selected()).toBe('Gamma');
  });

  it('runs the active item once on Enter, after closing', () => {
    runs[1].mockImplementation(() => expect(dialog().open).toBe(false));
    press('ArrowDown');
    press('Enter');
    expect(runs[1]).toHaveBeenCalledTimes(1);
    expect(runs[0]).not.toHaveBeenCalled();
    expect(dialog().open).toBe(false);
  });

  it('returns to the first result when the query changes, and announces the count', () => {
    press('ArrowDown');
    type('gam');
    expect(selected()).toBe('Gamma');
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'oneResult:1',
    );
  });

  it('does nothing on Enter without results', () => {
    type('zzz');
    press('Enter');
    press('ArrowDown');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    expect(dialog().open).toBe(true);
    runs.forEach((run) => expect(run).not.toHaveBeenCalled());
  });

  it('leaves Enter to the input method and to the close button', () => {
    press('Enter', input(), { isComposing: true });
    press('Enter', fixture.nativeElement.querySelector('.palette__close'));
    runs.forEach((run) => expect(run).not.toHaveBeenCalled());
  });

  it('reopens when the shortcut follows Escape before the next render', () => {
    // Browsers dispatch close asynchronously, so take it out of the stub and send it by hand.
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(isOpen()).toBe(false);
    isOpen.set(true);
    dialog().dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(isOpen()).toBe(true);
    expect(dialog().open).toBe(true);
  });

  it('follows a close forced by the browser', () => {
    dialog().open = false;
    dialog().dispatchEvent(new Event('close'));
    expect(isOpen()).toBe(false);
  });

  it('starts from an empty query each time it opens', () => {
    type('gam');
    isOpen.set(false);
    fixture.detectChanges();
    isOpen.set(true);
    fixture.detectChanges();
    expect(input().value).toBe('');
    expect(selected()).toBe('Alpha');
  });
});
