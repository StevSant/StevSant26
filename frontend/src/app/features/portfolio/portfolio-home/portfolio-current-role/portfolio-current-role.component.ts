import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Experience } from '@core/models';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';

/** The current job in full. Every other role is on the career trace, further up the page. */
@Component({
  selector: 'app-portfolio-current-role',
  imports: [RouterLink, SectionHeadingComponent, TrackInterestDirective, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-current-role.component.html',
})
export class PortfolioCurrentRoleComponent {
  protected readonly data = inject(PortfolioDataService);

  readonly experience = input.required<Experience | null>();
}
