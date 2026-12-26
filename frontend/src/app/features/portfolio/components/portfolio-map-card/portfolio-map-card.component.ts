import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { TranslateService } from '@core/services/translate.service';
import { GlobeComponent } from '@shared/components/globe/globe.component';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { formatGmtOffset } from '@shared/utils/format-gmt-offset.util';
import { formatLocation } from '@shared/utils/format-location.util';

/** The clock shows minutes, so this is often enough. */
const CLOCK_REFRESH_MS = 10_000;

/** Globe marking the profile's city, with the local time there. */
@Component({
  selector: 'app-portfolio-map-card',
  imports: [GlobeComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-map-card.component.html',
})
export class PortfolioMapCardComponent {
  private readonly translate = inject(TranslateService);

  readonly city = input('');
  /** ISO 3166 two-letter code */
  readonly countryCode = input('');
  /** IANA time zone, e.g. "America/Bogota" */
  readonly timezone = input('');
  readonly latitude = input(0);
  readonly longitude = input(0);

  /** Unset until the browser takes over: a prerendered time would be wrong. */
  private readonly now = signal<Date | null>(null);

  protected readonly location = computed(() =>
    formatLocation(this.city(), this.countryCode(), this.translate.currentLang()),
  );
  protected readonly gmtOffset = computed(() => formatGmtOffset(this.timezone()));
  protected readonly localTime = computed(() => {
    const now = this.now();
    // Without a valid zone the visitor's own time would be shown as if it were local there.
    if (!now || !this.gmtOffset()) return '';
    return new Intl.DateTimeFormat(this.translate.currentLang(), {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: this.timezone(),
    }).format(now);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.now.set(new Date());
      const timer = setInterval(() => this.now.set(new Date()), CLOCK_REFRESH_MS);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }
}
