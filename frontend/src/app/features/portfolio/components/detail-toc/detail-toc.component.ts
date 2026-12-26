import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { scrollToElement } from '@shared/utils/scroll-to-element.util';
import { TocItem } from '../../utils';

/** A section is current once its heading has passed this fraction of the viewport height. */
const ACTIVE_LINE = 0.3;
const ABOVE_VIEWPORT_PX = 100_000;

/** "On this page" links: a sticky column on wide screens, a sticky scrolling row on narrow ones. */
@Component({
  selector: 'app-detail-toc',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './detail-toc.component.html',
  host: { class: 'block' },
})
export class DetailTocComponent {
  private document = inject(DOCUMENT);
  private location = inject(Location);
  private router = inject(Router);

  items = input.required<TocItem[]>();
  protected activeId = signal('');
  private list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    afterRenderEffect((onCleanup) => {
      const items = this.items();
      if (typeof IntersectionObserver === 'undefined') return;
      const headings = items
        .map(({ id }) => this.document.getElementById(id))
        .filter((heading) => heading !== null);
      const observer = new IntersectionObserver(
        () => {
          const line = window.innerHeight * ACTIVE_LINE;
          const passed = headings.filter((heading) => heading.getBoundingClientRect().top <= line);
          this.activeId.set(passed.at(-1)?.id ?? '');
        },
        // Reaches far above the viewport, so a heading that has been passed keeps intersecting and
        // a jump straight to the top is noticed.
        { rootMargin: `${ABOVE_VIEWPORT_PX}px 0px -${(1 - ACTIVE_LINE) * 100}% 0px` },
      );
      headings.forEach((heading) => observer.observe(heading));
      onCleanup(() => observer.disconnect());
    });

    // Keep the current link in sight when the row scrolls sideways on narrow screens.
    afterRenderEffect(() => {
      const list = this.list().nativeElement;
      const link = list.querySelector<HTMLElement>(`[data-section="${this.activeId()}"]`);
      list.scrollLeft = link ? link.offsetLeft - list.offsetLeft : 0;
    });
  }

  /** Full path: with a `<base>` tag, a bare `#id` would point at the home page. */
  protected hrefFor(id: string): string {
    return `${this.router.url.split('#')[0]}#${id}`;
  }

  protected goTo(event: MouseEvent, id: string): void {
    const target = this.document.getElementById(id);
    if (!target || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    scrollToElement(target);
    target.focus({ preventScroll: true });
    this.location.replaceState(this.hrefFor(id));
    this.activeId.set(id);
  }
}
