import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Outer spacing and width of every inner page, lined up with the navbar. */
@Component({
  selector: 'app-portfolio-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="mx-auto max-w-6xl"><ng-content /></div>`,
  host: { class: 'block px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16' },
})
export class PortfolioPageComponent {}
