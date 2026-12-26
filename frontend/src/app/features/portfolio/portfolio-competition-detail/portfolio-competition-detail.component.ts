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
import { DocumentListComponent } from '../components/document-list/document-list.component';
import { DetailFact, TocItem, portfolioLink, splitLede } from '../utils';
import { Competition, Document, Project } from '@core/models';
import { formatLongDate } from '@shared/utils/format-long-date.util';

@Component({
  selector: 'app-portfolio-competition-detail',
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
    DocumentListComponent,
  ],
  templateUrl: './portfolio-competition-detail.component.html',
})
export class PortfolioCompetitionDetailComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private route = inject(ActivatedRoute);
  private seoService = inject(SeoService);
  private translate = inject(TranslateService);

  private id = toSignal(this.route.paramMap.pipe(map((params) => Number(params.get('id')))), {
    requireSync: true,
  });

  protected readonly backLink = portfolioLink('competitions');

  competition = computed<Competition | null>(() => this.data.getCompetitionById(this.id()) ?? null);
  images = computed(() => this.data.getAllImages('competition', this.id()));
  relatedProjects = computed<Project[]>(() =>
    this.data.getProjectsBySource('competition', this.id()),
  );
  documents = computed<Document[]>(() => this.data.getDocuments('competition', this.id()));
  usages = computed(() => this.data.getSkillUsages('competition', this.id()));

  name = computed(() => {
    const competition = this.competition();
    return competition ? this.data.getEntityTranslation(competition, 'name') : '';
  });
  description = computed(() => {
    const competition = this.competition();
    return splitLede(competition ? this.data.getEntityTranslation(competition, 'description') : '');
  });
  outcome = computed(() => {
    const competition = this.competition();
    return competition ? this.data.getEntityTranslation(competition, 'result') : '';
  });

  facts = computed<DetailFact[]>(() =>
    [
      { labelKey: 'portfolio.facts.organizer', value: this.competition()?.organizer ?? '' },
      {
        labelKey: 'portfolio.facts.date',
        value: formatLongDate(this.competition()?.date ?? null, this.data.currentLang()),
      },
    ].filter((fact) => fact.value),
  );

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
      const comp = this.competition();
      if (comp) this.updateSeo(comp);
      else if (this.data.isComplete()) {
        this.seoService.markNotFound(this.translate.instant('portfolio.notFound.title'));
      }
    });
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(comp: Competition): void {
    const name = this.data.getEntityTranslation(comp, 'name');
    const description = this.data.getEntityTranslation(comp, 'description');
    const siteUrl = this.seoService.getSiteUrl();
    const pageUrl = `${siteUrl}/competitions/${comp.id}`;
    const locale = this.translate.currentLang() === 'es' ? 'es_ES' : 'en_US';
    const imageUrl = this.data.getFirstImageUrl('competition', comp.id);
    const skillNames = this.data
      .getSkillUsages('competition', comp.id)
      .map((u) => this.data.getSkillName(u));

    this.seoService.updateMeta({
      title: name,
      description: description || undefined,
      image: imageUrl || undefined,
      url: pageUrl,
      type: 'article',
      locale,
      keywords: skillNames.length ? skillNames.join(', ') : undefined,
    });

    this.seoService.setJsonLd([
      this.seoService.buildEventSchema({
        name,
        description: description || undefined,
        startDate: comp.date,
        url: pageUrl,
        image: imageUrl,
      }),
      this.seoService.buildBreadcrumbSchema([
        { name: this.translate.instant('seo.home.title'), url: siteUrl },
        { name: this.translate.instant('seo.competitions.title'), url: `${siteUrl}/competitions` },
        { name, url: pageUrl },
      ]),
    ]);
  }
}
