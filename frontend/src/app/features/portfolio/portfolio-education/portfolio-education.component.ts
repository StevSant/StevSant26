import { Component, inject, OnInit, computed } from '@angular/core';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { EmptyStateComponent } from '../components/empty-state/empty-state.component';
import { TimelineEntryComponent } from '../components/timeline-entry/timeline-entry.component';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { LineIconComponent } from '@shared/components/line-icon';
import { ProgressiveImageComponent } from '@shared/components/progressive-image/progressive-image.component';
import { Education, EducationType } from '@core/models';
import { parseLocalDate } from '@shared/utils/parse-local-date.util';
import { PortfolioTimelineSkeletonComponent } from '@shared/components/portfolio-timeline-skeleton/portfolio-timeline-skeleton.component';

interface EducationGroup {
  type: EducationType;
  items: Education[];
}

const TYPE_ORDER: readonly EducationType[] = ['formal', 'course', 'certification'];

@Component({
  selector: 'app-portfolio-education',
  standalone: true,
  imports: [
    TranslatePipe,
    PortfolioPageComponent,
    SectionHeadingComponent,
    EmptyStateComponent,
    TimelineEntryComponent,
    TrackInterestDirective,
    LineIconComponent,
    ProgressiveImageComponent,
    PortfolioTimelineSkeletonComponent,
  ],
  templateUrl: './portfolio-education.component.html',
})
export class PortfolioEducationComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private seoService = inject(SeoService);
  private translate = inject(TranslateService);

  /** Formal studies, courses and certifications, each newest first. */
  educationGroups = computed<EducationGroup[]>(() => {
    const time = (education: Education) =>
      education.start_date ? parseLocalDate(education.start_date).getTime() : 0;
    const newestFirst = [...this.data.educations()].sort((a, b) => time(b) - time(a));
    return TYPE_ORDER.map((type) => ({
      type,
      items: newestFirst.filter((education) => (education.education_type || 'formal') === type),
    })).filter((group) => group.items.length > 0);
  });

  /** The degree or course name, or the institution when it has none. */
  title(education: Education): string {
    return this.data.getEntityTranslation(education, 'degree') || education.institution;
  }

  subtitle(education: Education): string {
    const field = this.data.getEntityTranslation(education, 'field_of_study');
    const parts =
      field && field !== this.title(education)
        ? [education.institution, field]
        : [education.institution];
    return parts.filter((part) => part !== this.title(education)).join(', ');
  }

  constructor() {
    whenDataReady(this.data, () => this.updateSeo());
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(): void {
    const siteUrl = this.seoService.getSiteUrl();
    const locale = this.translate.currentLang() === 'es' ? 'es_ES' : 'en_US';
    this.seoService.updateMeta({
      title: this.translate.instant('seo.education.title'),
      description: this.translate.instant('seo.education.description'),
      url: `${siteUrl}/education`,
      locale,
      keywords: this.translate.instant('seo.keywords.education'),
    });
    this.seoService.setJsonLd(
      this.seoService.buildBreadcrumbSchema([
        { name: this.translate.instant('seo.home.title'), url: siteUrl },
        { name: this.translate.instant('seo.education.title'), url: `${siteUrl}/education` },
      ]),
    );
  }
}
