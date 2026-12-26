import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Project } from '@core/models';
import { TranslateService } from '@core/services/translate.service';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { findProjectCompetition, formatMonth, portfolioLink } from '../../utils';
import { EntryCardComponent } from '../entry-card/entry-card.component';
import { ProjectLinksComponent } from '../project-links/project-links.component';
import { SkillTagsComponent } from '../skill-tags/skill-tags.component';

const MAX_SKILLS = { lead: 8, feature: 5, compact: 4 } as const;

/** A project in a list, led by the award it won when it is linked to a competition. */
@Component({
  selector: 'app-project-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EntryCardComponent, ProjectLinksComponent, SkillTagsComponent],
  templateUrl: './project-card.component.html',
  host: { class: 'block' },
})
export class ProjectCardComponent {
  protected data = inject(PortfolioDataService);
  private translate = inject(TranslateService);

  project = input.required<Project>();
  variant = input<'lead' | 'feature' | 'compact'>('feature');
  headingLevel = input<2 | 3>(2);
  priority = input(false);

  protected title = computed(() => this.data.getEntityTranslation(this.project(), 'title').trim());
  protected description = computed(() =>
    this.data.getEntityTranslation(this.project(), 'description'),
  );
  protected link = computed(() => portfolioLink('projects', this.project().id));
  protected imageUrl = computed(() => this.data.getFirstImageUrl('project', this.project().id));
  protected transitionName = computed(() => `project-image-${this.project().id}`);
  protected usages = computed(() => this.data.getSkillUsages('project', this.project().id));
  protected maxSkills = computed(() => MAX_SKILLS[this.variant()]);

  protected outcome = computed(() => {
    const competition = findProjectCompetition(this.project(), this.data.competitions());
    return competition ? this.data.getEntityTranslation(competition, 'result') : '';
  });

  protected meta = computed(() => {
    const date = formatMonth(this.project().created_at, this.data.currentLang());
    const partCount = this.data.getSubProjects(this.project().id).length;
    const parts =
      partCount > 1 ? this.translate.instant('portfolio.partCount', { count: partCount }) : '';
    return [date, parts].filter(Boolean).join(', ');
  });
}
