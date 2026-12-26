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
import { ProjectLinksComponent } from '../components/project-links/project-links.component';
import {
  DetailFact,
  TocItem,
  findProjectCompetition,
  formatMonth,
  mergeSkillUsages,
  nextItem,
  portfolioLink,
  splitLede,
} from '../utils';
import { Project } from '@core/models';

@Component({
  selector: 'app-portfolio-project-detail',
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
    ProjectLinksComponent,
  ],
  templateUrl: './portfolio-project-detail.component.html',
})
export class PortfolioProjectDetailComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private route = inject(ActivatedRoute);
  private seoService = inject(SeoService);
  private translate = inject(TranslateService);

  private id = toSignal(this.route.paramMap.pipe(map((params) => Number(params.get('id')))), {
    requireSync: true,
  });

  project = computed<Project | null>(() => this.data.getProjectById(this.id()) ?? null);
  images = computed(() => this.data.getAllImages('project', this.id()));
  subProjects = computed(() => this.data.getSubProjects(this.id()));
  parentProject = computed<Project | null>(() => {
    const parentId = this.project()?.parent_project_id;
    return parentId ? (this.data.getProjectById(parentId) ?? null) : null;
  });

  title = computed(() => {
    const project = this.project();
    return project ? this.data.getEntityTranslation(project, 'title').trim() : '';
  });
  description = computed(() => {
    const project = this.project();
    return splitLede(project ? this.data.getEntityTranslation(project, 'description') : '');
  });

  private competition = computed(() => {
    const project = this.project();
    return project ? findProjectCompetition(project, this.data.competitions()) : null;
  });
  outcome = computed(() => {
    const competition = this.competition();
    return competition ? this.data.getEntityTranslation(competition, 'result') : '';
  });

  /** Skills of the project and all its parts. */
  usages = computed(() =>
    mergeSkillUsages(
      [this.id(), ...this.subProjects().map((part) => part.id)].map((id) =>
        this.data.getSkillUsages('project', id),
      ),
    ),
  );

  facts = computed<DetailFact[]>(() => {
    const project = this.project();
    if (!project) return [];
    const parent = this.parentProject();
    const competition = this.competition();
    const date = formatMonth(project.created_at, this.data.currentLang());
    return [
      ...(parent
        ? [
            {
              labelKey: 'portfolio.facts.partOf',
              value: this.data.getEntityTranslation(parent, 'title'),
              link: portfolioLink('projects', parent.id),
            },
          ]
        : []),
      ...(competition
        ? [
            {
              labelKey: 'portfolio.facts.builtFor',
              value: this.data.getEntityTranslation(competition, 'name'),
              link: portfolioLink('competitions', competition.id),
            },
          ]
        : []),
      ...(date ? [{ labelKey: 'portfolio.facts.date', value: date }] : []),
    ];
  });

  backLink = computed(() => {
    const parent = this.parentProject();
    return parent ? portfolioLink('projects', parent.id) : portfolioLink('projects');
  });
  backLabel = computed(() => {
    const parent = this.parentProject();
    return parent
      ? this.data.getEntityTranslation(parent, 'title')
      : this.translate.instant('portfolio.allProjects');
  });

  /** The next part of the same project, or the next project in the list. */
  nextProject = computed(() => {
    const parent = this.parentProject();
    const siblings = parent ? this.data.getSubProjects(parent.id) : this.data.projects();
    return nextItem(siblings, this.id());
  });

  extraItems = computed<TocItem[]>(() =>
    this.subProjects().length > 0
      ? [{ id: 'project-parts', label: this.translate.instant('portfolio.projectParts') }]
      : [],
  );

  constructor() {
    whenDataReady(this.data, () => {
      const p = this.project();
      if (p) this.updateSeo(p);
      else if (this.data.isComplete()) {
        this.seoService.markNotFound(this.translate.instant('portfolio.notFound.title'));
      }
    });
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(p: Project): void {
    const title = this.data.getEntityTranslation(p, 'title');
    const description = this.data.getEntityTranslation(p, 'description');
    const siteUrl = this.seoService.getSiteUrl();
    const pageUrl = `${siteUrl}/projects/${p.id}`;
    const locale = this.translate.currentLang() === 'es' ? 'es_ES' : 'en_US';
    const imageUrl = this.data.getFirstImageUrl('project', p.id);
    const skillNames = this.data
      .getSkillUsages('project', p.id)
      .map((u) => this.data.getSkillName(u));
    const profile = this.data.profile();
    const author = profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : '';

    this.seoService.updateMeta({
      title,
      description: description || undefined,
      image: imageUrl || undefined,
      url: pageUrl,
      type: 'article',
      locale,
      author,
      keywords: skillNames.length ? skillNames.join(', ') : undefined,
    });

    this.seoService.setJsonLd([
      this.seoService.buildProjectSchema({
        name: title,
        description: description || undefined,
        url: pageUrl,
        image: imageUrl,
        dateCreated: p.created_at,
        author,
        keywords: skillNames,
      }),
      this.seoService.buildBreadcrumbSchema([
        { name: this.translate.instant('seo.home.title'), url: siteUrl },
        { name: this.translate.instant('seo.projects.title'), url: `${siteUrl}/projects` },
        { name: title, url: pageUrl },
      ]),
    ]);
  }
}
