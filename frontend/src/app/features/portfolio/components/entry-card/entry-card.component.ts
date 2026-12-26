import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AmbientImageComponent } from '@shared/components/ambient-image/ambient-image.component';
import { ProgressiveImageComponent } from '@shared/components/progressive-image/progressive-image.component';

/**
 * One project, award or event in a list. The title link covers the whole card; anything projected
 * into it (skills, external links) sits above that link and stays clickable.
 *
 * - `lead`: image beside the text at full width, for the entry that should be read first.
 * - `feature`: image above the text.
 * - `compact`: small thumbnail beside the text, for the rest of a list.
 */
@Component({
  selector: 'app-entry-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AmbientImageComponent, NgTemplateOutlet, RouterLink, ProgressiveImageComponent],
  templateUrl: './entry-card.component.html',
  host: { class: 'group relative block' },
})
export class EntryCardComponent {
  variant = input<'lead' | 'feature' | 'compact'>('feature');
  heading = input.required<string>();
  headingLevel = input<2 | 3>(2);
  link = input.required<(string | number)[]>();
  imageUrl = input<string | null>(null);
  /** Screenshots read from the top; photos keep their subject in the centre. */
  imagePosition = input<'top' | 'center'>('top');
  /** Set to morph the image into the one on the detail page. Must be unique within a page. */
  transitionName = input<string | null>(null);
  /** Award or result. The most prominent line of the card when there is one. */
  outcome = input('');
  meta = input('');
  description = input('');
  /** Loads the image at once. For the first card on a page. */
  priority = input(false);

  protected titleClass = computed(() => {
    if (this.variant() === 'lead') return 'poster text-5xl sm:text-6xl';
    return this.variant() === 'compact' ? 'poster text-2xl' : 'poster text-4xl';
  });
}
