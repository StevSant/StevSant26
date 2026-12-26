import { Component, ElementRef, inject, OnInit, signal, computed, viewChild } from '@angular/core';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { EmptyStateComponent } from '../components/empty-state/empty-state.component';
import { NextStepsComponent } from '../components/next-steps/next-steps.component';
import { ProjectCardComponent } from '../components/project-card/project-card.component';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import {
  PortfolioFilterComponent,
  FilterOptionGroup,
} from '@shared/components/portfolio-filter/portfolio-filter.component';
import { PortfolioGridSkeletonComponent } from '@shared/components/portfolio-grid-skeleton/portfolio-grid-skeleton.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { countPages } from '@shared/utils/count-pages.util';
import { paginate } from '@shared/utils/paginate.util';
import { scrollToElement } from '@shared/utils/scroll-to-element.util';
import { urlPageState } from '@shared/utils/url-page-state';

/** Projects shown large, after the lead one, before the list turns compact. */
const FEATURE_COUNT = 2;

@Component({
  selector: 'app-portfolio-projects',
  standalone: true,
  imports: [
    TranslatePipe,
    PortfolioPageComponent,
    SectionHeadingComponent,
    EmptyStateComponent,
    NextStepsComponent,
    ProjectCardComponent,
    TrackInterestDirective,
    PortfolioFilterComponent,
    PortfolioGridSkeletonComponent,
    PaginationComponent,
  ],
  templateUrl: './portfolio-projects.component.html',
})
export class PortfolioProjectsComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private seoService = inject(SeoService);
  private translateService = inject(TranslateService);

  searchText = signal('');
  selectedSkill = signal('');

  private grid = viewChild<ElementRef<HTMLElement>>('grid');
  private pageState = urlPageState();

  /** One lead project, two features and four rows of two. */
  readonly pageSize = 11;
  readonly minLastPage = 2;

  totalPages = computed(() =>
    countPages(this.filteredProjects().length, this.pageSize, this.minLastPage),
  );

  /** The URL page, clamped so a hand-typed `?page=99` lands on the last page. */
  currentPage = computed(() => Math.min(this.pageState.page(), this.totalPages()));

  isFiltered = computed(() => !!this.searchText() || !!this.selectedSkill());

  skillFilterGroups = computed<FilterOptionGroup[]>(() => {
    return this.data.getGroupedSkillNamesBySourceType('project').map((g) => ({
      label: g.category,
      options: g.names.map((n) => ({ label: n, value: n })),
    }));
  });

  filteredProjects = computed(() => {
    let projects = this.data.projects();
    const search = this.searchText().toLowerCase();
    const skill = this.selectedSkill();

    if (search) {
      projects = projects.filter((p) => {
        const title = this.data.getEntityTranslation(p, 'title').toLowerCase();
        const desc = this.data.getEntityTranslation(p, 'description').toLowerCase();
        return title.includes(search) || desc.includes(search);
      });
    }

    if (skill) {
      projects = projects.filter((p) => {
        // Check skill usages on the parent project itself
        const parentUsages = this.data.getSkillUsages('project', p.id);
        if (parentUsages.some((u) => this.data.getSkillName(u) === skill)) return true;
        // Also check skill usages on any child/sub-projects
        const children = this.data.getSubProjects(p.id);
        return children.some((child) => {
          const childUsages = this.data.getSkillUsages('project', child.id);
          return childUsages.some((u) => this.data.getSkillName(u) === skill);
        });
      });
    }

    return projects;
  });

  pagedProjects = computed(() =>
    paginate(this.filteredProjects(), this.currentPage(), this.pageSize, this.totalPages()),
  );

  /** The first projects are shown large. A filtered list or a later page is one plain list. */
  private isRanked = computed(() => this.currentPage() === 1 && !this.isFiltered());
  leadProject = computed(() => (this.isRanked() ? (this.pagedProjects()[0] ?? null) : null));
  featureProjects = computed(() =>
    this.isRanked() ? this.pagedProjects().slice(1, 1 + FEATURE_COUNT) : [],
  );
  listedProjects = computed(() =>
    this.isRanked() ? this.pagedProjects().slice(1 + FEATURE_COUNT) : this.pagedProjects(),
  );

  onSearchChange(text: string): void {
    this.searchText.set(text);
    this.pageState.goToPage(1, true);
  }

  onSkillFilterChange(skill: string): void {
    this.selectedSkill.set(skill);
    this.pageState.goToPage(1, true);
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
      title: this.translateService.instant('seo.projects.title'),
      description: this.translateService.instant('seo.projects.description'),
      url: `${siteUrl}/projects`,
      locale,
      keywords: this.translateService.instant('seo.keywords.projects'),
    });
    this.seoService.setJsonLd(
      this.seoService.buildBreadcrumbSchema([
        { name: this.translateService.instant('seo.home.title'), url: siteUrl },
        { name: this.translateService.instant('seo.projects.title'), url: `${siteUrl}/projects` },
      ]),
    );
  }
}
