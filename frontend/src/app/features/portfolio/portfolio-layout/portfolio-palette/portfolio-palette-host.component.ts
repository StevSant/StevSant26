import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { isPaletteShortcut } from '@shared/components/command-palette/is-palette-shortcut.util';
import { isApplePlatform } from './is-apple-platform.util';
import { PaletteState } from './palette-state.service';
import { PortfolioPaletteComponent } from './portfolio-palette.component';

/**
 * Listens for the shortcut and loads the palette the first time it opens. It lives in the
 * portfolio layout, so the shortcut does not exist on the dashboard or login routes.
 */
@Component({
  selector: 'app-portfolio-palette-host',
  imports: [PortfolioPaletteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @defer (when state.isOpen(); prefetch on idle) {
      <app-portfolio-palette />
    }
  `,
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class PortfolioPaletteHostComponent {
  protected readonly state = inject(PaletteState);

  protected onKeydown(event: KeyboardEvent): void {
    if (!isPaletteShortcut(event, isApplePlatform())) return;
    event.preventDefault();
    this.state.toggle();
  }
}
