import { Component, input } from '@angular/core';

/**
 * Left-aligned section or page title, shared by the home page and the inner pages.
 * Use `level` 1 for the single title of a page and 2 for the sections inside it.
 */
@Component({
  selector: 'app-section-heading',
  standalone: true,
  templateUrl: './section-heading.component.html',
  host: { class: 'block mb-8 sm:mb-10' },
})
export class SectionHeadingComponent {
  heading = input.required<string>();
  subheading = input<string>('');
  level = input<1 | 2>(2);
}
