import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Project } from '@core/models';
import { AmbientImageComponent } from '@shared/components/ambient-image/ambient-image.component';
import { LineIconComponent } from '@shared/components/line-icon';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { SkillIconComponent } from '@shared/components/skill-icon/skill-icon.component';
import { ScrollRevealDirective } from '@shared/directives/scroll-reveal.directive';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { getHeadlinePart } from '@shared/utils/get-headline-part.util';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { ShowcaseProject } from './showcase-project.model';

const MAX_SKILLS = 7;

/** Pinned projects: one large lead, chosen for its award when there is one, then the others. */
@Component({
  selector: 'app-portfolio-featured-projects',
  imports: [
    AmbientImageComponent,
    LineIconComponent,
    NgTemplateOutlet,
    RouterLink,
    ScrollRevealDirective,
    SectionHeadingComponent,
    SkillIconComponent,
    TrackInterestDirective,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-featured-projects.component.html',
})
export class PortfolioFeaturedProjectsComponent {
  private readonly data = inject(PortfolioDataService);

  readonly pinnedProjects = input<Project[]>([]);

  private readonly showcase = computed(() =>
    this.pinnedProjects()
      .map((project) => this.toShowcase(project))
      .sort((a, b) => Number(!!b.award) - Number(!!a.award)),
  );
  protected readonly lead = computed(() => this.showcase().at(0));
  protected readonly others = computed(() => this.showcase().slice(1));

  private toShowcase(project: Project): ShowcaseProject {
    const image = this.data.getAllImages('project', project.id).at(0);
    return {
      id: project.id,
      title: this.data.getEntityTranslation(project, 'title'),
      description: this.data.getEntityTranslation(project, 'description'),
      demoUrl: project.demo_url,
      imageUrl: image?.url ?? null,
      imageAlt: image?.alt_text ?? null,
      award: this.awardOf(project),
      skills: this.skillsOf(project),
    };
  }

  /** The project's own skills first, then those recorded only on its sub-projects. */
  private skillsOf(project: Project): string[] {
    const names = [project, ...this.data.getSubProjects(project.id)]
      .flatMap((p) => this.data.getSkillUsages('project', p.id))
      .map((usage) => this.data.getSkillName(usage))
      .filter(Boolean);
    return [...new Set(names)].slice(0, MAX_SKILLS);
  }

  private awardOf(project: Project): string {
    // The database holds both 'competition' and 'competitions' as the source type.
    const isFromCompetition = String(project.source_type ?? '').startsWith('competition');
    if (!isFromCompetition || project.source_id == null) return '';
    const competition = this.data.getCompetitionById(project.source_id);
    const result = competition ? this.data.getEntityTranslation(competition, 'result') : '';
    if (!result) return '';
    const name = this.data.getEntityTranslation(competition, 'name');
    return `${getHeadlinePart(result)}, ${getHeadlinePart(name)}`;
  }
}
