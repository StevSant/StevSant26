import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  WritableSignal,
  computed,
  effect,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { LineIconComponent } from '../line-icon';
import { buildPaletteSections } from './build-palette-sections.util';
import { CommandPaletteItem } from './command-palette-item.model';
import { visibleTags } from './visible-tags.util';

/**
 * Searchable list of commands in a modal dialog. The native dialog element supplies the focus
 * trap, the inert background and the focus restore. Focus stays in the input while
 * `aria-activedescendant` follows the arrows.
 */
@Component({
  selector: 'app-command-palette',
  imports: [TranslatePipe, LineIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './command-palette.component.html',
  styleUrl: './command-palette.component.css',
})
export class CommandPaletteComponent {
  readonly items = input.required<readonly CommandPaletteItem[]>();
  /**
   * The signal itself rather than its value: closing and reopening within one frame leaves the
   * value unchanged, and a plain binding would miss it.
   */
  readonly isOpen = input.required<WritableSignal<boolean>>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly searchBox = viewChild.required<ElementRef<HTMLInputElement>>('searchBox');

  /** Close events still to come from closes made here, which the state already reflects. */
  private ownCloseEvents = 0;

  protected readonly query = signal('');
  protected readonly sections = computed(() => buildPaletteSections(this.items(), this.query()));
  protected readonly results = computed(() => this.sections().flatMap(({ items }) => items));

  /** Returns to the first result whenever the results change. */
  protected readonly activeIndex = linkedSignal({ source: this.results, computation: () => 0 });
  protected readonly activeItem = computed(() => this.results().at(this.activeIndex()));

  constructor() {
    effect(() => {
      const shouldOpen = this.isOpen()();
      const dialog = this.dialog().nativeElement;
      if (shouldOpen === dialog.open) return;
      untracked(() => (shouldOpen ? this.show(dialog) : this.close()));
    });
  }

  protected optionId(item: CommandPaletteItem): string {
    return `palette-option-${item.id}`;
  }

  protected detailFor(item: CommandPaletteItem): string {
    return item.detail ?? visibleTags(item, this.query()).join(', ');
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Enter and the arrows belong to the input method while it is composing.
    if (event.isComposing) return;

    switch (event.key) {
      case 'ArrowDown':
        this.move(1);
        break;
      case 'ArrowUp':
        this.move(-1);
        break;
      case 'Enter':
        // The close button handles its own Enter.
        if (event.target instanceof HTMLButtonElement) return;
        this.select(this.activeItem());
        break;
      case 'Escape':
        this.close();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected select(item: CommandPaletteItem | undefined): void {
    if (!item) return;
    // Close first so focus is back on the page before the command moves it or navigates.
    this.close();
    void item.run();
  }

  /** The dialog's padding box is covered by its content, so a click on itself is the backdrop. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  /**
   * Updates the state at once, because the native close event arrives a moment later, long enough
   * for a quick reopen to act on stale state.
   */
  protected close(event?: Event): void {
    event?.preventDefault();
    this.isOpen().set(false);
    if (!this.dialog().nativeElement.open) return;
    this.ownCloseEvents++;
    this.dialog().nativeElement.close();
  }

  /** Covers closes the browser forces, such as a repeated back gesture. */
  protected onNativeClose(): void {
    if (this.ownCloseEvents > 0) this.ownCloseEvents--;
    else this.isOpen().set(false);
  }

  private show(dialog: HTMLDialogElement): void {
    this.query.set('');
    this.activeIndex.set(0);
    dialog.showModal();
    // On touch screens focusing the input would cover the suggestions with the keyboard.
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    (isTouch ? dialog : this.searchBox().nativeElement).focus();
  }

  private move(step: number): void {
    const items = this.results();
    if (items.length === 0) return;
    const next = (this.activeIndex() + step + items.length) % items.length;
    this.activeIndex.set(next);
    document.getElementById(this.optionId(items[next]))?.scrollIntoView({ block: 'nearest' });
  }
}
