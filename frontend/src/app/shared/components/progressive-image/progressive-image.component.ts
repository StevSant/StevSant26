import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { buildImageSrcset } from '@shared/utils/build-image-srcset.util';

/**
 * Image that downloads at the size it is shown, over a placeholder that holds its space.
 *
 * The image itself is never hidden, so it also shows in prerendered pages before hydration. If the
 * resized versions are unavailable it falls back to the original file.
 *
 * Usage:
 *   <app-progressive-image
 *     src="https://example.com/image.jpg"
 *     alt="Description"
 *     sizes="(min-width: 1024px) 360px, 100vw"
 *     containerClass="w-full h-40"
 *     imgClass="object-cover"
 *   />
 */
@Component({
  selector: 'app-progressive-image',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progressive-image.component.html',
})
export class ProgressiveImageComponent {
  /** Full-resolution image URL */
  src = input.required<string>();
  /** Alt text for accessibility */
  alt = input<string>('');
  /** Displayed width of the image, in `sizes` attribute syntax */
  sizes = input<string>('100vw');
  /** Set on images above the fold: loads at once and before other images */
  priority = input<boolean>(false);
  /** CSS classes for the container div */
  containerClass = input<string>('');
  /** CSS classes for the img element */
  imgClass = input<string>('');
  /** Loading strategy, ignored for priority images */
  loading = input<'lazy' | 'eager'>('lazy');
  /** Decoding strategy */
  decoding = input<'async' | 'sync' | 'auto'>('async');

  private image = viewChild.required<ElementRef<HTMLImageElement>>('image');
  /** Image whose resized versions failed to load */
  private failedSrc = signal<string | null>(null);

  protected srcset = computed(() =>
    this.failedSrc() === this.src() ? null : buildImageSrcset(this.src()),
  );

  constructor() {
    // A prerendered image can fail before Angular starts listening for its events.
    afterNextRender(() => {
      const image = this.image().nativeElement;
      if (!image.complete || !image.currentSrc) return;
      if (image.naturalWidth === 0) this.onImageError();
    });
  }

  onImageError(): void {
    if (this.srcset()) this.failedSrc.set(this.src());
  }
}
