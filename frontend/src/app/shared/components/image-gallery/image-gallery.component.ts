import { Component, computed, input, linkedSignal, signal } from '@angular/core';
import { Image } from '@core/models';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { ImageLightboxComponent } from '../image-lightbox/image-lightbox.component';
import { ProgressiveImageComponent } from '../progressive-image/progressive-image.component';

/** The images of one entity: a large one that opens full screen, and thumbnails to change it. */
@Component({
  selector: 'app-image-gallery',
  standalone: true,
  imports: [LineIconComponent, TranslatePipe, ImageLightboxComponent, ProgressiveImageComponent],
  templateUrl: './image-gallery.component.html',
  host: {
    class: 'block',
    '(keydown.ArrowRight)': 'onArrow($event, 1)',
    '(keydown.ArrowLeft)': 'onArrow($event, -1)',
  },
})
export class ImageGalleryComponent {
  /** The images to display */
  images = input.required<Image[]>();

  /** Fallback alt text when image has no alt_text */
  fallbackAlt = input<string>('');

  /** Set to morph the large image from the card that links here. Must be unique within a page. */
  transitionName = input<string | null>(null);

  /** `contain` keeps photos whole on a neutral ground; `cover` fills the frame from the top. */
  fit = input<'contain' | 'cover'>('contain');

  /** Back to the first image whenever the images change, e.g. going to the next project. */
  selectedIndex = linkedSignal({ source: this.images, computation: () => 0 });
  lightboxOpen = signal(false);

  currentImage = computed<Image | null>(() => this.images()[this.selectedIndex()] ?? null);
  hasMultiple = computed(() => this.images().length > 1);

  selectImage(index: number): void {
    this.selectedIndex.set(index);
  }

  step(offset: number): void {
    const count = this.images().length;
    if (count > 1) this.selectedIndex.update((index) => (index + offset + count) % count);
  }

  protected onArrow(event: Event, offset: number): void {
    // The lightbox is a child of this element and handles its own keys.
    if (this.lightboxOpen() || !this.hasMultiple()) return;
    event.preventDefault();
    this.step(offset);
  }
}
