import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profile } from '@core/models';
import { TranslateService } from '@core/services/translate.service';
import { LineIconComponent } from '@shared/components/line-icon';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { formatLocation } from '@shared/utils/format-location.util';
import { CvService } from '../../services/cv.service';

/** Closing invitation: the email in plain sight, the contact form and the CV. */
@Component({
  selector: 'app-portfolio-contact-cta',
  imports: [LineIconComponent, RouterLink, TrackInterestDirective, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-contact-cta.component.html',
})
export class PortfolioContactCtaComponent {
  protected readonly cv = inject(CvService);
  private readonly translate = inject(TranslateService);

  readonly profile = input.required<Profile | null>();

  protected readonly location = computed(() => {
    const profile = this.profile();
    return formatLocation(profile?.city, profile?.country_code, this.translate.currentLang());
  });
}
