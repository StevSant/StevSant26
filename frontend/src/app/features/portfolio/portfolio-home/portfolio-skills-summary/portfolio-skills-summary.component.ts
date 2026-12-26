import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { SkillIconComponent } from '@shared/components/skill-icon/skill-icon.component';
import { ScrollRevealDirective } from '@shared/directives/scroll-reveal.directive';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { countSkillUsage } from './count-skill-usage.util';

const MAX_PROJECT_SKILLS = 6;

/** Skills backed by evidence: the ones used in the current job, and the most used in projects. */
@Component({
  selector: 'app-portfolio-skills-summary',
  imports: [
    RouterLink,
    ScrollRevealDirective,
    SectionHeadingComponent,
    SkillIconComponent,
    TrackInterestDirective,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-skills-summary.component.html',
})
export class PortfolioSkillsSummaryComponent {
  private readonly data = inject(PortfolioDataService);

  /** Current employer, if any */
  readonly company = input<string>('');

  protected readonly workSkills = computed(() => {
    if (!this.company()) return [];
    const roles = this.data.getExperiencesByCompany(this.company());
    return countSkillUsage(
      roles.map((role) => this.data.getSkillUsages('experience', role.id)),
      (usage) => this.data.getSkillName(usage),
    );
  });

  protected readonly projectCount = computed(() => this.data.projects().length);

  protected readonly projectSkills = computed(() => {
    const families = this.data
      .projects()
      .map((project) => [project, ...this.data.getSubProjects(project.id)]);
    return countSkillUsage(
      families.map((family) => family.flatMap((p) => this.data.getSkillUsages('project', p.id))),
      (usage) => this.data.getSkillName(usage),
    )
      .filter((skill) => skill.count > 1)
      .slice(0, MAX_PROJECT_SKILLS);
  });
}
