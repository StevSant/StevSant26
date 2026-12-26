import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Experience } from '@core/models';
import { TranslateService } from '@core/services/translate.service';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { getHeadlinePart } from '@shared/utils/get-headline-part.util';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { formatMonth, groupExperiencesByCompany } from '../../utils';
import { buildCareerTrace } from './build-career-trace.util';
import { TraceGroup } from './trace-group.model';
import { TraceSpan } from './trace-span.model';

/** Past this point of the axis a caption goes before its mark, or it would leave the chart. */
const CAPTION_FLIP_PERCENT = 50;

/** Shortest bar, as a share of the axis, that has room for its dates. */
const MIN_LABELLED_PERCENT = 25;

/**
 * The career drawn like a request trace, the chart backend engineers read all day: one row per
 * place, one bar per role, at its real dates. On load a playhead replays it once, in CSS only.
 */
@Component({
  selector: 'app-portfolio-career-trace',
  imports: [LineIconComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-career-trace.component.html',
  styleUrl: './portfolio-career-trace.component.css',
})
export class PortfolioCareerTraceComponent {
  private readonly data = inject(PortfolioDataService);
  private readonly translate = inject(TranslateService);

  protected readonly captionFlip = CAPTION_FLIP_PERCENT;
  protected readonly minLabelled = MIN_LABELLED_PERCENT;

  protected readonly trace = computed(() =>
    buildCareerTrace(
      [...this.studyGroups(), ...this.workGroups(), this.projectGroup(), this.awardGroup()],
      new Date(),
    ),
  );

  protected nameOf(span: TraceSpan): string {
    return [span.caption, span.label, span.period].filter(Boolean).join(', ');
  }

  private studyGroups(): TraceGroup[] {
    return this.data.educations().map((education) => {
      const degree = this.data.getEntityTranslation(education, 'degree');
      return {
        icon: 'education',
        label: degree,
        detail: education.institution,
        entries: [
          {
            key: `education-${education.id}`,
            kind: 'study',
            label: degree,
            period: this.data.formatDateRange(education.start_date, education.end_date),
            link: ['education'],
            startDate: education.start_date,
            endDate: education.end_date,
          },
        ],
      };
    });
  }

  /** Oldest company first, so the rows step down towards today. */
  private workGroups(): TraceGroup[] {
    return [...groupExperiencesByCompany(this.data.experiences())]
      .reverse()
      .map(({ company, roles }) => ({
        icon: 'briefcase',
        label: company,
        detail: this.roleOf(roles[0]),
        entries: roles.map((role) => ({
          key: `experience-${role.id}`,
          kind: 'work',
          label: this.roleOf(role),
          period: this.data.formatDateRange(role.start_date, role.end_date),
          link: ['experience', role.id],
          startDate: role.start_date,
          endDate: role.end_date,
        })),
      }));
  }

  private projectGroup(): TraceGroup {
    return {
      icon: 'projects',
      label: this.translate.instant('portfolio.nav.projects'),
      detail: '',
      entries: this.data.projects().map((project) => ({
        key: `project-${project.id}`,
        kind: 'project',
        label: this.data.getEntityTranslation(project, 'title'),
        period: formatMonth(project.created_at, this.data.currentLang()),
        link: ['projects', project.id],
        startDate: project.created_at,
        endDate: null,
        isMoment: true,
      })),
    };
  }

  private awardGroup(): TraceGroup {
    return {
      icon: 'trophy',
      label: this.translate.instant('portfolio.home.trace.awards'),
      detail: '',
      entries: this.data.competitions().map((competition) => ({
        key: `competition-${competition.id}`,
        kind: 'award',
        label: this.data.getEntityTranslation(competition, 'name'),
        period: formatMonth(competition.date, this.data.currentLang()),
        link: ['competitions', competition.id],
        startDate: competition.date,
        endDate: null,
        isMoment: true,
        caption: getHeadlinePart(this.data.getEntityTranslation(competition, 'result')),
      })),
    };
  }

  private roleOf(experience: Experience): string {
    return this.data.getEntityTranslation(experience, 'role');
  }
}
