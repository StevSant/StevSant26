import { Component, inject, OnInit, computed } from '@angular/core';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { EmptyStateComponent } from '../components/empty-state/empty-state.component';
import { EntryCardComponent } from '../components/entry-card/entry-card.component';
import { NextStepsComponent } from '../components/next-steps/next-steps.component';
import { formatMonth, portfolioLink } from '../utils';
import { PortfolioGridSkeletonComponent } from '@shared/components/portfolio-grid-skeleton/portfolio-grid-skeleton.component';
import { Competition } from '@core/models';
import { parseLocalDate } from '@shared/utils/parse-local-date.util';

@Component({
  selector: 'app-portfolio-competitions',
  standalone: true,
  imports: [
    TranslatePipe,
    PortfolioPageComponent,
    SectionHeadingComponent,
    EmptyStateComponent,
    EntryCardComponent,
    NextStepsComponent,
    PortfolioGridSkeletonComponent,
  ],
  templateUrl: './portfolio-competitions.component.html',
})
export class PortfolioCompetitionsComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private seoService = inject(SeoService);
  private translateService = inject(TranslateService);

  /** Newest first. */
  competitions = computed(() => {
    const time = (competition: Competition) =>
      competition.date ? parseLocalDate(competition.date).getTime() : 0;
    return [...this.data.competitions()].sort((a, b) => time(b) - time(a));
  });

  detailLink(competition: Competition): (string | number)[] {
    return portfolioLink('competitions', competition.id);
  }

  meta(competition: Competition): string {
    return [competition.organizer, formatMonth(competition.date, this.data.currentLang())]
      .filter(Boolean)
      .join(', ');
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
      title: this.translateService.instant('seo.competitions.title'),
      description: this.translateService.instant('seo.competitions.description'),
      url: `${siteUrl}/competitions`,
      locale,
      keywords: this.translateService.instant('seo.keywords.competitions'),
    });
    this.seoService.setJsonLd(
      this.seoService.buildBreadcrumbSchema([
        { name: this.translateService.instant('seo.home.title'), url: siteUrl },
        {
          name: this.translateService.instant('seo.competitions.title'),
          url: `${siteUrl}/competitions`,
        },
      ]),
    );
  }
}
