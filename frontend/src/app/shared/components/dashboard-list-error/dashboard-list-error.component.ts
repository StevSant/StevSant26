import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Error state for dashboard lists whose data failed to load.
 * Replaces the misleading "empty state" that used to show when a fetch threw,
 * and offers an explicit retry action.
 */
@Component({
  selector: 'app-dashboard-list-error',
  standalone: true,
  imports: [MatIcon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-list-error.component.html',
})
export class DashboardListErrorComponent {
  /** i18n key for the error headline; defaults to a generic load-error message. */
  message = input<string>('common.loadError');

  /** Emitted when the user clicks "Retry". */
  retry = output<void>();
}
