import { Component, ElementRef, inject, OnInit, computed, viewChild } from '@angular/core';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { EmptyStateComponent } from '../components/empty-state/empty-state.component';
import { EntryCardComponent } from '../components/entry-card/entry-card.component';
import { formatMonth, portfolioLink } from '../utils';
import { PortfolioGridSkeletonComponent } from '@shared/components/portfolio-grid-skeleton/portfolio-grid-skeleton.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { Event } from '@core/models';
import { countPages } from '@shared/utils/count-pages.util';
import { paginate } from '@shared/utils/paginate.util';
import { scrollToElement } from '@shared/utils/scroll-to-element.util';
import { urlPageState } from '@shared/utils/url-page-state';

@Component({
  selector: 'app-portfolio-events',
  standalone: true,
  imports: [
    TranslatePipe,
    PortfolioPageComponent,
    SectionHeadingComponent,
    EmptyStateComponent,
    EntryCardComponent,
    PortfolioGridSkeletonComponent,
    PaginationComponent,
  ],
  templateUrl: './portfolio-events.component.html',
})
export class PortfolioEventsComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private seoService = inject(SeoService);
  private translateService = inject(TranslateService);

  private grid = viewChild<ElementRef<HTMLElement>>('grid');
  private pageState = urlPageState();

  readonly pageSize = 6;
  readonly minLastPage = 2;

  totalPages = computed(() =>
    countPages(this.data.events().length, this.pageSize, this.minLastPage),
  );

  /** The URL page, clamped so a hand-typed `?page=99` lands on the last page. */
  currentPage = computed(() => Math.min(this.pageState.page(), this.totalPages()));

  pagedEvents = computed(() =>
    paginate(this.data.events(), this.currentPage(), this.pageSize, this.totalPages()),
  );

  detailLink(event: Event): (string | number)[] {
    return portfolioLink('events', event.id);
  }

  date(event: Event): string {
    return formatMonth(event.assisted_at, this.data.currentLang());
  }

  onPageChange(page: number): void {
    this.pageState.goToPage(page);
    scrollToElement(this.grid()?.nativeElement);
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
      title: this.translateService.instant('seo.events.title'),
      description: this.translateService.instant('seo.events.description'),
      url: `${siteUrl}/events`,
      locale,
      keywords: this.translateService.instant('seo.keywords.events'),
    });
    this.seoService.setJsonLd(
      this.seoService.buildBreadcrumbSchema([
        { name: this.translateService.instant('seo.home.title'), url: siteUrl },
        { name: this.translateService.instant('seo.events.title'), url: `${siteUrl}/events` },
      ]),
    );
  }
}
