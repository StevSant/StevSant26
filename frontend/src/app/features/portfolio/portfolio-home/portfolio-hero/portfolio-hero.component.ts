import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profile } from '@core/models';
import { TranslateService } from '@core/services/translate.service';
import { LineIconComponent } from '@shared/components/line-icon';
import { ProgressiveImageComponent } from '@shared/components/progressive-image/progressive-image.component';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { formatGmtOffset } from '@shared/utils/format-gmt-offset.util';
import { formatLocation } from '@shared/utils/format-location.util';
import { CvService } from '../../services/cv.service';

/** First screen: who, current role, availability, location, and the CV one click away. */
@Component({
  selector: 'app-portfolio-hero',
  imports: [
    LineIconComponent,
    ProgressiveImageComponent,
    RouterLink,
    TrackInterestDirective,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-hero.component.html',
})
export class PortfolioHeroComponent {
  protected readonly cv = inject(CvService);
  private readonly translate = inject(TranslateService);

  readonly profile = input.required<Profile | null>();
  readonly avatarUrl = input<string | null>(null);
  readonly role = input<string>('');
  /** Current employer, if any */
  readonly company = input<string>('');

  protected readonly fullName = computed(() =>
    [this.profile()?.first_name, this.profile()?.last_name].filter(Boolean).join(' '),
  );

  protected readonly location = computed(() => {
    const profile = this.profile();
    return formatLocation(profile?.city, profile?.country_code, this.translate.currentLang());
  });

  protected readonly gmtOffset = computed(() => formatGmtOffset(this.profile()?.timezone));
}
