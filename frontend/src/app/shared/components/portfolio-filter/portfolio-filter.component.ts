import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterOptionGroup {
  label: string;
  options: FilterOption[];
}

/** One compact row above a list: free text search and, when there are options, a select. */
@Component({
  selector: 'app-portfolio-filter',
  standalone: true,
  imports: [FormsModule, LineIconComponent, TranslatePipe],
  templateUrl: './portfolio-filter.component.html',
  host: { class: 'block' },
})
export class PortfolioFilterComponent {
  /** Translation key naming the search field, also shown as its placeholder */
  placeholder = input<string>('portfolio.filter.searchPlaceholder');

  /** Options to filter by, grouped. Without groups only the search is shown */
  filterGroups = input<FilterOptionGroup[]>([]);

  /** Translation key naming the select */
  filterLabel = input<string>('');

  /** Translation key of the option that clears the select */
  allLabel = input<string>('portfolio.filter.all');

  /** Emitted when the search text changes */
  searchChange = output<string>();

  /** Emitted when an option is chosen; empty when the select is cleared */
  filterChange = output<string>();

  searchText = signal('');
  selectedFilter = signal('');

  onSearchInput(value: string): void {
    this.searchText.set(value);
    this.searchChange.emit(value);
  }

  onFilterSelect(value: string): void {
    this.selectedFilter.set(value);
    this.filterChange.emit(value);
  }

  /** Clears both fields and tells the list, for "show all" buttons in empty states. */
  reset(): void {
    this.onSearchInput('');
    this.onFilterSelect('');
  }
}
