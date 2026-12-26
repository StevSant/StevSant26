import { Directive, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs/operators';

let nextPanelId = 0;

/**
 * Behaviour for a button that shows and hides a panel, following the ARIA disclosure pattern.
 * It closes on Escape, on a click or focus elsewhere, and on navigation. Arrow keys move through
 * the panel. Put it on an element holding both parts and bind them to the exported state:
 *
 *   <div appDisclosure #menu="appDisclosure">
 *     <button [attr.aria-controls]="menu.panelId" [attr.aria-expanded]="menu.isOpen()"
 *             (click)="menu.toggle()">
 *     <div [id]="menu.panelId" [hidden]="!menu.isOpen()">
 */
@Directive({
  selector: '[appDisclosure]',
  exportAs: 'appDisclosure',
  host: {
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusOut($event)',
    '(document:pointerdown)': 'onPointerDown($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class DisclosureDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly panelId = `disclosure-panel-${nextPanelId++}`;
  readonly isOpen = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.close());
  }

  toggle(): void {
    this.isOpen.update((isOpen) => !isOpen);
  }

  close(): void {
    this.isOpen.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as Node;
    const onTrigger = this.trigger()?.contains(target) ?? false;
    if (!onTrigger && !this.panel()?.contains(target)) return;

    if (onTrigger && event.key === 'ArrowDown' && !this.isOpen()) {
      event.preventDefault();
      this.isOpen.set(true);
      // The panel is still hidden, and cannot take focus, until the next render.
      setTimeout(() => this.controls().at(0)?.focus());
      return;
    }
    if (!this.isOpen()) return;

    const controls = this.controls();
    const index = controls.indexOf(target as HTMLElement);
    const next: Record<string, HTMLElement | undefined> = {
      ArrowDown: controls.at((index + 1) % controls.length),
      ArrowUp: controls.at(Math.max(index, 0) - 1),
      Home: controls.at(0),
      End: controls.at(-1),
    };
    if (!next[event.key]) return;
    event.preventDefault();
    next[event.key]?.focus();
  }

  protected onFocusOut(event: FocusEvent): void {
    const movedTo = event.relatedTarget as Node | null;
    if (movedTo && !this.contains(movedTo)) this.close();
  }

  protected onPointerDown(event: Event): void {
    if (this.isOpen() && !this.contains(event.target as Node)) this.close();
  }

  protected onEscape(): void {
    if (!this.isOpen()) return;
    const hadFocus = this.panel()?.contains(document.activeElement);
    this.close();
    if (hadFocus) this.trigger()?.focus();
  }

  private contains(node: Node): boolean {
    return Boolean(this.trigger()?.contains(node) || this.panel()?.contains(node));
  }

  private trigger(): HTMLElement | null {
    return this.host.nativeElement.querySelector(`[aria-controls="${this.panelId}"]`);
  }

  private panel(): HTMLElement | null {
    return this.host.nativeElement.querySelector(`#${this.panelId}`);
  }

  private controls(): HTMLElement[] {
    const candidates = this.panel()?.querySelectorAll<HTMLElement>('a[href], button:enabled') ?? [];
    return Array.from(candidates).filter((control) => !control.closest('[hidden]'));
  }
}
