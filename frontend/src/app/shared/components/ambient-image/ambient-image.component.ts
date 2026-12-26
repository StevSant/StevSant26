import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ProgressiveImageComponent } from '@shared/components/progressive-image/progressive-image.component';

/**
 * Screenshot standing on a grey field made from its own light and shade: a tiny copy of the image,
 * enlarged, blurred and stripped of colour, so only the screenshot itself is in colour.
 *
 * Set the outer shape with a class on the host: `<app-ambient-image class="aspect-16/10" ... />`.
 */
@Component({
  selector: 'app-ambient-image',
  imports: [ProgressiveImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ambient-image.component.html',
  styleUrl: './ambient-image.component.css',
  host: { class: 'relative block overflow-hidden rounded-lg' },
})
export class AmbientImageComponent {
  readonly src = input.required<string>();
  readonly alt = input('');
  /** Displayed width of the screenshot, in `sizes` attribute syntax */
  readonly sizes = input('100vw');
  readonly priority = input(false);
  /** Morphs the screenshot into the one on another page. Must be unique within a page. */
  readonly transitionName = input<string | null>(null);
}
