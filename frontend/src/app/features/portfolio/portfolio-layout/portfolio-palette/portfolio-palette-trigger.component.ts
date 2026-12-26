import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { isApplePlatform } from './is-apple-platform.util';
import { PaletteState } from './palette-state.service';

@Component({
  selector: 'app-portfolio-palette-trigger',
  imports: [LineIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="trigger"
      [class.trigger--wide]="wide()"
      [attr.aria-label]="'portfolio.palette.title' | translate"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      (click)="state.open()"
    >
      <app-line-icon name="search" />
      <span class="trigger__label">{{ 'portfolio.palette.trigger' | translate }}</span>
      <kbd class="trigger__keys">{{ shortcut() }}</kbd>
    </button>
  `,
  styleUrl: './portfolio-palette-trigger.component.css',
})
export class PortfolioPaletteTriggerComponent {
  protected readonly state = inject(PaletteState);

  /** Fills its container, for the mobile menu. */
  readonly wide = input(false);

  /** The server cannot know the platform, so Apple's symbol replaces this after the first render. */
  protected readonly shortcut = signal('Ctrl K');

  constructor() {
    afterNextRender(() => {
      if (isApplePlatform()) this.shortcut.set('⌘K');
    });
  }
}
