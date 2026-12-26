import {
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  inject,
  input,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const HIDDEN_CLASS = 'scroll-reveal';
const VISIBLE_CLASS = 'scroll-reveal--visible';
/** Reveal once the element is slightly inside the viewport, whatever its height. */
const VIEWPORT_MARGIN = '0px 0px -8% 0px';
/** Slightly longer than the CSS reveal, to clean up even if transitionend never fires. */
const REVEAL_DURATION_MS = 500;

/**
 * Reveals an element the first time it scrolls into view. Elements already on screen when the page
 * renders are never hidden, so prerendered content does not flash, and nothing is hidden without
 * JavaScript or with reduced motion.
 */
@Directive({
  selector: '[appScrollReveal]',
  standalone: true,
})
export class ScrollRevealDirective {
  private element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private observer?: IntersectionObserver;
  private cleanupTimer?: ReturnType<typeof setTimeout>;

  /** Delay in ms before the reveal starts, to stagger siblings. */
  revealDelay = input<number>(0);

  /** 'default' (rises) | 'slide-left' | 'slide-right' | 'fade' */
  revealVariant = input<string>('default');

  constructor() {
    afterNextRender({ read: () => this.setup() });
    inject(DestroyRef).onDestroy(() => {
      this.observer?.disconnect();
      clearTimeout(this.cleanupTimer);
    });
  }

  private setup(): void {
    if (!this.isBrowser || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (this.element.getBoundingClientRect().top < window.innerHeight) return;

    this.element.style.setProperty('--reveal-delay', `${this.revealDelay()}ms`);
    this.element.classList.add(HIDDEN_CLASS, this.variantClass());
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) this.reveal();
      },
      { rootMargin: VIEWPORT_MARGIN },
    );
    this.observer.observe(this.element);
  }

  private reveal(): void {
    this.observer?.disconnect();
    this.element.classList.add(VISIBLE_CLASS);
    // Hand the element back to its own styles, so hover transitions are not slowed by the reveal.
    this.cleanupTimer = setTimeout(() => {
      this.element.classList.remove(HIDDEN_CLASS, VISIBLE_CLASS, this.variantClass());
      this.element.style.removeProperty('--reveal-delay');
    }, this.revealDelay() + REVEAL_DURATION_MS);
  }

  private variantClass(): string {
    return `${HIDDEN_CLASS}--${this.revealVariant()}`;
  }
}
