import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Experience } from '@core/models';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { ScrollRevealDirective } from '@shared/directives/scroll-reveal.directive';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';

/** The current job in full, the earlier roles in the same company, and other ongoing work. */
@Component({
  selector: 'app-portfolio-current-role',
  imports: [
    RouterLink,
    ScrollRevealDirective,
    SectionHeadingComponent,
    TrackInterestDirective,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-current-role.component.html',
})
export class PortfolioCurrentRoleComponent {
  protected readonly data = inject(PortfolioDataService);

  readonly experience = input.required<Experience | null>();

  protected readonly earlierRoles = computed(() => {
    const current = this.experience();
    if (!current) return [];
    return this.data.getExperiencesByCompany(current.company).filter((e) => e.id !== current.id);
  });

  protected readonly otherOngoing = computed(() => {
    const current = this.experience();
    return this.data
      .experiences()
      .filter((e) => !e.end_date && e.start_date && e.company !== current?.company);
  });

  protected roleOf(experience: Experience): string {
    return this.data.getEntityTranslation(experience, 'role');
  }

  protected periodOf(experience: Experience): string {
    return this.data.formatDateRange(experience.start_date, experience.end_date);
  }
}
