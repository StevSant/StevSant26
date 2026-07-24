import { Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Hides an `<img>` (or swaps to a provided fallback URL) when its source fails
 * to load, preventing the browser's broken-image glyph from rendering.
 *
 * Skill icons come from remote CDNs (stored in the database) and can 404, so
 * this keeps the UI clean when an icon URL is unavailable.
 *
 * Usage:
 *   <img [src]="iconUrl" appImgFallback />              // hides on error
 *   <img [src]="iconUrl" [appImgFallback]="fallbackUrl" /> // tries fallback, then hides
 */
@Directive({
  selector: 'img[appImgFallback]',
  standalone: true,
  host: {
    '(error)': 'onError()',
  },
})
export class ImgFallbackDirective {
  private el = inject<ElementRef<HTMLImageElement>>(ElementRef);

  /** Optional fallback image URL to try before hiding the element. */
  appImgFallback = input<string>('');

  private triedFallback = false;

  onError(): void {
    const img = this.el.nativeElement;
    const fallback = this.appImgFallback();

    if (fallback && !this.triedFallback && img.src !== fallback) {
      this.triedFallback = true;
      img.src = fallback;
      return;
    }

    // No usable fallback — hide to avoid the broken-image glyph.
    img.style.display = 'none';
  }
}
