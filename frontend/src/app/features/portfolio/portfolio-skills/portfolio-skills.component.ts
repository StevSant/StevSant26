import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortfolioDataService, SkillCategoryWithSkills } from '../services/portfolio-data.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { EmptyStateComponent } from '../components/empty-state/empty-state.component';
import { NextStepsComponent } from '../components/next-steps/next-steps.component';
import { SkillEvidence, SkillStrength, buildSkillEvidence, portfolioLink } from '../utils';
import { SkillIconComponent } from '@shared/components/skill-icon/skill-icon.component';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import {
  PortfolioFilterComponent,
  FilterOptionGroup,
} from '@shared/components/portfolio-filter/portfolio-filter.component';
import { PortfolioSkillsSkeletonComponent } from '@shared/components/portfolio-skills-skeleton/portfolio-skills-skeleton.component';

const LANGUAGES_CATEGORY_CODE = 'languages';
/** The category row carries a `code` that the shared model does not declare. */
const isSpokenLanguages = (category: SkillCategoryWithSkills): boolean =>
  (category as SkillCategoryWithSkills & { code?: string }).code === LANGUAGES_CATEGORY_CODE;
const STRENGTHS: readonly SkillStrength[] = ['core', 'strong', 'working'];

@Component({
  selector: 'app-portfolio-skills',
  standalone: true,
  imports: [
    RouterLink,
    TranslatePipe,
    PortfolioPageComponent,
    SectionHeadingComponent,
    EmptyStateComponent,
    NextStepsComponent,
    SkillIconComponent,
    TrackInterestDirective,
    PortfolioFilterComponent,
    PortfolioSkillsSkeletonComponent,
  ],
  templateUrl: './portfolio-skills.component.html',
})
export class PortfolioSkillsComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private translate = inject(TranslateService);
  private seoService = inject(SeoService);

  searchText = signal('');
  selectedCategory = signal('');

  private technicalCategories = computed(() =>
    this.data.skillCategories().filter((category) => !isSpokenLanguages(category)),
  );

  categoryFilterGroups = computed<FilterOptionGroup[]>(() => [
    {
      label: this.translate.instant('portfolio.filter.category'),
      options: this.technicalCategories().map((category) => ({
        label: this.data.getCategoryName(category),
        value: String(category.id),
      })),
    },
  ]);

  private evidence = computed(() =>
    buildSkillEvidence({
      skills: this.technicalCategories().flatMap((category) => category.skills),
      projects: this.data.projects(),
      experiences: this.data.experiences(),
      subProjectsOf: (id) => this.data.getSubProjects(id),
      usagesOf: (type, id) => this.data.getSkillUsages(type, id),
    }),
  );

  filteredSkills = computed(() => {
    const search = this.searchText().trim().toLowerCase();
    const category = this.selectedCategory();
    return this.evidence().filter(
      ({ skill }) =>
        (!category || String(skill.skill_category_id) === category) &&
        (!search || this.name(skill).toLowerCase().includes(search)),
    );
  });

  /** Skills by how strongly the work on this site backs them. Empty groups are left out. */
  strengthGroups = computed(() =>
    STRENGTHS.map((strength) => ({
      strength,
      skills: this.filteredSkills().filter((item) => item.strength === strength),
    })).filter((group) => group.skills.length > 0),
  );

  languages = computed(() =>
    this.data
      .skillCategories()
      .filter(isSpokenLanguages)
      .flatMap((category) => category.skills),
  );

  name(skill: SkillEvidence['skill']): string {
    return this.data.getEntityTranslation(skill, 'name');
  }

  /** Where the skill was used: roles first, then projects. */
  uses({ roles, projects }: SkillEvidence): { label: string; link: (string | number)[] }[] {
    const companies = new Map(
      [...roles].reverse().map((role) => [role.company, portfolioLink('experience', role.id)]),
    );
    return [
      ...[...companies].map(([label, link]) => ({ label, link })),
      ...projects.map((project) => ({
        label: this.shortTitle(this.data.getEntityTranslation(project, 'title')),
        link: portfolioLink('projects', project.id),
      })),
    ];
  }

  onSearchChange(text: string): void {
    this.searchText.set(text);
  }

  onCategoryFilterChange(categoryId: string): void {
    this.selectedCategory.set(categoryId);
  }

  /** "mesaYA - Restaurant Reservation Platform" reads as "mesaYA" inside a list of links. */
  private shortTitle(title: string): string {
    return title.split(' - ')[0].trim();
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
      title: this.translate.instant('seo.skills.title'),
      description: this.translate.instant('seo.skills.description'),
      url: `${siteUrl}/skills`,
      locale,
      keywords: this.translate.instant('seo.keywords.skills'),
    });
    this.seoService.setJsonLd(
      this.seoService.buildBreadcrumbSchema([
        { name: this.translate.instant('seo.home.title'), url: siteUrl },
        { name: this.translate.instant('seo.skills.title'), url: `${siteUrl}/skills` },
      ]),
    );
  }
}
