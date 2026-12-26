import { Component, inject, OnInit, computed } from '@angular/core';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { OUTCOME_SECTION_KEYS } from '../services/outcome-section-keys.const';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { EmptyStateComponent } from '../components/empty-state/empty-state.component';
import { NextStepsComponent } from '../components/next-steps/next-steps.component';
import { SkillTagsComponent } from '../components/skill-tags/skill-tags.component';
import { TimelineEntryComponent } from '../components/timeline-entry/timeline-entry.component';
import { extractBoldLeads, groupExperiencesByCompany, portfolioLink } from '../utils';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { ImgFallbackDirective } from '@shared/directives/img-fallback.directive';
import { PortfolioTimelineSkeletonComponent } from '@shared/components/portfolio-timeline-skeleton/portfolio-timeline-skeleton.component';
import { Experience } from '@core/models';

@Component({
  selector: 'app-portfolio-experience',
  standalone: true,
  imports: [
    TranslatePipe,
    PortfolioPageComponent,
    SectionHeadingComponent,
    EmptyStateComponent,
    NextStepsComponent,
    SkillTagsComponent,
    TimelineEntryComponent,
    TrackInterestDirective,
    ImgFallbackDirective,
    PortfolioTimelineSkeletonComponent,
  ],
  templateUrl: './portfolio-experience.component.html',
})
export class PortfolioExperienceComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private seoService = inject(SeoService);
  private translateService = inject(TranslateService);

  /** Newest first, so the current job is the first thing read. */
  companies = computed(() => groupExperiencesByCompany(this.data.experiences()));

  detailLink(role: Experience): (string | number)[] {
    return portfolioLink('experience', role.id);
  }

  /** Titles of the results written up on the role's page. */
  highlights(role: Experience): string[] {
    return this.data
      .getContentSections('experience', role.id)
      .filter((section) => OUTCOME_SECTION_KEYS.includes(section.section_key ?? ''))
      .flatMap((section) => extractBoldLeads(this.data.getSectionBody(section)));
  }

  constructor() {
    whenDataReady(this.data, () => this.updateSeo());
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(): void {
    const siteUrl = this.seoService.getSiteUrl();
    const locale = this.translateService.currentLang() === 'es' ? 'es_ES' : 'en_US';
    this.seoService.updateMeta({
      title: this.translateService.instant('seo.experience.title'),
      description: this.translateService.instant('seo.experience.description'),
      url: `${siteUrl}/experience`,
      locale,
      keywords: this.translateService.instant('seo.keywords.experience'),
    });
    this.seoService.setJsonLd(
      this.seoService.buildBreadcrumbSchema([
        { name: this.translateService.instant('seo.home.title'), url: siteUrl },
        {
          name: this.translateService.instant('seo.experience.title'),
          url: `${siteUrl}/experience`,
        },
      ]),
    );
  }
}
