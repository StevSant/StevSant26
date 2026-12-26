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
import { Document, Event, Project } from '@core/models';
import { formatLongDate } from '@shared/utils/format-long-date.util';

@Component({
  selector: 'app-portfolio-event-detail',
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
  templateUrl: './portfolio-event-detail.component.html',
})
export class PortfolioEventDetailComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private route = inject(ActivatedRoute);
  private seoService = inject(SeoService);
  private translate = inject(TranslateService);

  private id = toSignal(this.route.paramMap.pipe(map((params) => Number(params.get('id')))), {
    requireSync: true,
  });

  protected readonly backLink = portfolioLink('events');

  event = computed<Event | null>(() => this.data.getEventById(this.id()) ?? null);
  images = computed(() => this.data.getAllImages('event', this.id()));
  relatedProjects = computed<Project[]>(() => this.data.getProjectsBySource('event', this.id()));
  documents = computed<Document[]>(() => this.data.getDocuments('event', this.id()));
  usages = computed(() => this.data.getSkillUsages('event', this.id()));

  name = computed(() => {
    const event = this.event();
    return event ? this.data.getEntityTranslation(event, 'name') : '';
  });
  description = computed(() => {
    const event = this.event();
    return splitLede(event ? this.data.getEntityTranslation(event, 'description') : '');
  });

  facts = computed<DetailFact[]>(() =>
    [
      {
        labelKey: 'portfolio.facts.date',
        value: formatLongDate(this.event()?.assisted_at ?? null, this.data.currentLang()),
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
      const evt = this.event();
      if (evt) this.updateSeo(evt);
      else if (this.data.isComplete()) {
        this.seoService.markNotFound(this.translate.instant('portfolio.notFound.title'));
      }
    });
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(evt: Event): void {
    const name = this.data.getEntityTranslation(evt, 'name');
    const description = this.data.getEntityTranslation(evt, 'description');
    const siteUrl = this.seoService.getSiteUrl();
    const pageUrl = `${siteUrl}/events/${evt.id}`;
    const locale = this.translate.currentLang() === 'es' ? 'es_ES' : 'en_US';
    const imageUrl = this.data.getFirstImageUrl('event', evt.id);

    this.seoService.updateMeta({
      title: name,
      description: description || undefined,
      image: imageUrl || undefined,
      url: pageUrl,
      type: 'article',
      locale,
    });

    this.seoService.setJsonLd([
      this.seoService.buildEventSchema({
        name,
        description: description || undefined,
        startDate: evt.assisted_at,
        url: pageUrl,
        image: imageUrl,
      }),
      this.seoService.buildBreadcrumbSchema([
        { name: this.translate.instant('seo.home.title'), url: siteUrl },
        { name: this.translate.instant('seo.events.title'), url: `${siteUrl}/events` },
        { name, url: pageUrl },
      ]),
    ]);
  }
}
