import { Component, input } from '@angular/core';
import { LineIconComponent, LineIconName } from '@shared/components/line-icon';

/**
 * Left-aligned section or page title, shared by the home page and the inner pages.
 * Use `level` 1 for the single title of a page and 2 for the sections inside it.
 */
@Component({
  selector: 'app-section-heading',
  standalone: true,
  imports: [LineIconComponent],
  templateUrl: './section-heading.component.html',
  host: { '[class]': "level() === 1 ? 'block page-band' : 'block mb-8 sm:mb-10'" },
})
export class SectionHeadingComponent {
  heading = input.required<string>();
  subheading = input<string>('');
  /** Beside a section title; large, on the far side of the band, for a page title. */
  icon = input<LineIconName | null>(null);
  level = input<1 | 2>(2);
}
