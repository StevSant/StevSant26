import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LINE_ICON_PATHS } from './line-icon.paths';
import { LineIconName } from './line-icon-name.type';

/** Decorative inline icon. It inherits colour and scales with font size, and needs no icon font. */
@Component({
  selector: 'app-line-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      @for (path of paths(); track path) {
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" [attr.d]="path" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      width: 1.125rem;
      height: 1.125rem;
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class LineIconComponent {
  readonly name = input.required<LineIconName>();
  protected readonly paths = computed<readonly string[]>(() => LINE_ICON_PATHS[this.name()]);
}
