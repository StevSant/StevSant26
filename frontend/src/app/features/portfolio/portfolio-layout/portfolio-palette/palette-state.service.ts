import { Injectable, signal } from '@angular/core';

/** Open state of the command palette, shared by its triggers and the lazily loaded dialog. */
@Injectable({ providedIn: 'root' })
export class PaletteState {
  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
  }

  toggle(): void {
    this.isOpen.update((isOpen) => !isOpen);
  }
}
