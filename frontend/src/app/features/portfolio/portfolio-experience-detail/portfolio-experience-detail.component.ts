import { Component, computed, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { ImageGalleryComponent } from '@shared/components/image-gallery/image-gallery.component';
import { PortfolioDetailSkeletonComponent } from '@shared/components/portfolio-detail-skeleton/portfolio-detail-skeleton.component';
import { DetailHeaderComponent } from '../components/detail-header/detail-header.component';
import { NextStepsComponent } from '../components/next-steps/next-steps.component';
import { PortfolioContentSectionsComponent } from '../components/portfolio-content-sections/portfolio-content-sections.component';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { ProjectCardComponent } from '../components/project-card/project-card.component';
import { PortfolioNotFoundComponent } from '../portfolio-not-found/portfolio-not-found.component';
import { CompanyRolesComponent } from '../components/company-roles/company-roles.component';
import { DocumentListComponent } from '../components/document-list/document-list.component';
import { DetailFact, TocItem, portfolioLink, splitLede } from '../utils';
import { Document, Experience, Project } from '@core/models';

@Component({
  selector: 'app-portfolio-experience-detail',
  standalone: true,
  imports: [
    TranslatePipe,
    ImageGalleryComponent,
    PortfolioDetailSkeletonComponent,
    DetailHeaderComponent,
    NextStepsComponent,
    PortfolioContentSectionsComponent,
    PortfolioPageComponent,
    ProjectCardComponent,
    PortfolioNotFoundComponent,
    CompanyRolesComponent,
    DocumentListComponent,
  ],
  templateUrl: './portfolio-experience-detail.component.html',
})
export class PortfolioExperienceDetailComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private route = inject(ActivatedRoute);
  private seoService = inject(SeoService);
  private translate = inject(TranslateService);

  private id = toSignal(this.route.paramMap.pipe(map((params) => Number(params.get('id')))), {
    requireSync: true,
  });

  protected readonly backLink = portfolioLink('experience');

  experience = computed<Experience | null>(() => this.data.getExperienceById(this.id()) ?? null);
  images = computed(() => this.data.getAllImages('experience', this.id()));
  relatedProjects = computed<Project[]>(() =>
    this.data.getProjectsBySource('experience', this.id()),
  );
  documents = computed<Document[]>(() => this.data.getDocuments('experience', this.id()));
  usages = computed(() => this.data.getSkillUsages('experience', this.id()));

  role = computed(() => {
    const experience = this.experience();
    return experience ? this.data.getEntityTranslation(experience, 'role') : '';
  });
  description = computed(() => {
    const experience = this.experience();
    return splitLede(experience ? this.data.getEntityTranslation(experience, 'description') : '');
  });

  facts = computed<DetailFact[]>(() => {
    const experience = this.experience();
    if (!experience) return [];
    const { start_date: start, end_date: end } = experience;
    return [
      { labelKey: 'portfolio.facts.dates', value: this.data.formatDateRange(start, end) },
      { labelKey: 'portfolio.facts.duration', value: this.data.formatDuration(start, end) },
    ].filter((fact) => fact.value);
  });

  /**
   * Every role held at this company, newest first, including the one on screen.
   * A single entry means there is no progression to show, so the block stays hidden.
   */
  rolesAtCompany = computed<Experience[]>(() => {
    const exp = this.experience();
    if (!exp) return [];
    return this.data.getExperiencesByCompany(exp.company);
  });

  /** Links to the sections this page adds after the written ones. */
  extraItems = computed<TocItem[]>(() => [
    ...(this.relatedProjects().length > 0
      ? [{ id: 'related-projects', label: this.translate.instant('portfolio.relatedProjects') }]
      : []),
    ...(this.documents().length > 0
      ? [{ id: 'documents', label: this.translate.instant('portfolio.documents') }]
      : []),
  ]);

  constructor() {
    whenDataReady(this.data, () => {
      const exp = this.experience();
      if (exp) this.updateSeo(exp);
      else if (this.data.isComplete()) {
        this.seoService.markNotFound(this.translate.instant('portfolio.notFound.title'));
      }
    });
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(exp: Experience): void {
    const role = this.data.getEntityTranslation(exp, 'role');
    const description = this.data.getEntityTranslation(exp, 'description');
    const siteUrl = this.seoService.getSiteUrl();
    const pageUrl = `${siteUrl}/experience/${exp.id}`;
    const locale = this.translate.currentLang() === 'es' ? 'es_ES' : 'en_US';
    const imageUrl = this.data.getFirstImageUrl('experience', exp.id);
    const profile = this.data.profile();
    const author = profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : '';
    const title = `${role} — ${exp.company}`;

    this.seoService.updateMeta({
      title,
      description: description || undefined,
      image: imageUrl || undefined,
      url: pageUrl,
      type: 'article',
      locale,
      author,
    });

    this.seoService.setJsonLd([
      this.seoService.buildExperienceSchema({
        personName: author,
        roleName: role,
        companyName: exp.company,
        startDate: exp.start_date,
        endDate: exp.end_date,
        description: description || undefined,
      }),
      this.seoService.buildBreadcrumbSchema([
        { name: this.translate.instant('seo.home.title'), url: siteUrl },
        { name: this.translate.instant('seo.experience.title'), url: `${siteUrl}/experience` },
        { name: title, url: pageUrl },
      ]),
    ]);
  }
}
