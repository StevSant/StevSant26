import {
  Component,
  DOCUMENT,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Image } from '@core/models';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Full-screen image viewer. While open it keeps keyboard focus inside and the page behind it
 * still; on close focus returns to whatever opened it.
 */
@Component({
  selector: 'app-image-lightbox',
  standalone: true,
  imports: [CdkTrapFocus, LineIconComponent, TranslatePipe],
  templateUrl: './image-lightbox.component.html',
  host: {
    '(document:keydown.escape)': 'close()',
    '(document:keydown.arrowright)': 'onArrow($event, 1)',
    '(document:keydown.arrowleft)': 'onArrow($event, -1)',
  },
})
export class ImageLightboxComponent implements OnInit, OnDestroy {
  private document = inject(DOCUMENT);
  private previousOverflow = '';

  /** All images to navigate through */
  images = input.required<Image[]>();

  /** The index of the image to show first */
  startIndex = input<number>(0);

  /** Fallback alt text */
  fallbackAlt = input<string>('');

  /** Emits when the lightbox should close */
  closed = output<void>();

  selectedIndex = linkedSignal(() => this.startIndex());
  zoomed = signal(false);

  currentImage = computed<Image | null>(() => this.images()[this.selectedIndex()] ?? null);
  hasMultiple = computed(() => this.images().length > 1);

  ngOnInit(): void {
    this.previousOverflow = this.document.body.style.overflow;
    this.document.body.style.overflow = 'hidden';
  }

  ngOnDestroy(): void {
    this.document.body.style.overflow = this.previousOverflow;
  }

  step(offset: number): void {
    const count = this.images().length;
    if (count <= 1) return;
    this.zoomed.set(false);
    this.selectedIndex.update((index) => (index + offset + count) % count);
  }

  toggleZoom(): void {
    this.zoomed.update((zoomed) => !zoomed);
  }

  close(): void {
    this.closed.emit();
  }

  protected onArrow(event: Event, offset: number): void {
    // Zoomed in, the arrow keys scroll the image instead.
    if (this.zoomed() || !this.hasMultiple()) return;
    event.preventDefault();
    this.step(offset);
  }
}
