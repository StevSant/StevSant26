import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Profile } from '@core/models';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { SafeHtmlPipe } from '@shared/pipes/safe-html.pipe';
import { PortfolioMapCardComponent } from '../../components/portfolio-map-card/portfolio-map-card.component';

@Component({
  selector: 'app-portfolio-about',
  imports: [PortfolioMapCardComponent, SafeHtmlPipe, SectionHeadingComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-about.component.html',
})
export class PortfolioAboutComponent {
  readonly bio = input<string>('');
  readonly profile = input.required<Profile | null>();

  protected readonly hasLocation = computed(() => {
    const profile = this.profile();
    return !!(profile?.city && profile.latitude != null && profile.longitude != null);
  });
}
