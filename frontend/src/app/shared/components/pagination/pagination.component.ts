import { Component, input, output, computed } from '@angular/core';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { MatIcon } from '@angular/material/icon';
import { countPages } from '@shared/utils/count-pages.util';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [TranslatePipe, MatIcon],
  templateUrl: './pagination.component.html',
})
export class PaginationComponent {
  /** Total number of items */
  totalItems = input.required<number>();

  /** Current page (1-based) */
  currentPage = input<number>(1);

  /** Items per page */
  pageSize = input<number>(10);

  /** A last page with fewer items than this is shown as part of the page before it */
  minLastPage = input<number>(1);

  /** Emitted when the page changes */
  pageChange = output<number>();

  totalPages = computed(() => countPages(this.totalItems(), this.pageSize(), this.minLastPage()));

  /** Visible page numbers for pagination buttons */
  visiblePages = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];

    if (total <= 5) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push(-1); // ellipsis
      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (current < total - 2) pages.push(-1); // ellipsis
      pages.push(total);
    }

    return pages;
  });

  startItem = computed(() => {
    const total = this.totalItems();
    if (total === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  endItem = computed(() =>
    this.currentPage() >= this.totalPages()
      ? this.totalItems()
      : this.currentPage() * this.pageSize(),
  );

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.currentPage()) {
      this.pageChange.emit(page);
    }
  }

  previousPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }
}
