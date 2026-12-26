import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';

/**
 * A dated entry: dates in a fixed column so they scan vertically, the substance beside them.
 * Used for roles and studies. Details go in the projected content.
 */
@Component({
  selector: 'app-timeline-entry',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './timeline-entry.component.html',
  host: { class: 'block' },
})
export class TimelineEntryComponent {
  protected data = inject(PortfolioDataService);

  heading = input.required<string>();
  subheading = input('');
  startDate = input.required<string | null>();
  endDate = input.required<string | null>();
  /** Detail page, when there is one. */
  link = input<(string | number)[] | null>(null);

  protected isCurrent = computed(() => !!this.startDate() && !this.endDate());
  protected dateRange = computed(() => this.data.formatDateRange(this.startDate(), this.endDate()));
  protected duration = computed(() => this.data.formatDuration(this.startDate(), this.endDate()));
}
