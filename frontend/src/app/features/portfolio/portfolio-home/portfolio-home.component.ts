import { Component, inject, OnInit, computed } from '@angular/core';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';

import { PortfolioHomeSkeletonComponent } from '@shared/components/portfolio-home-skeleton/portfolio-home-skeleton.component';
import { PortfolioHeroComponent } from './portfolio-hero/portfolio-hero.component';
import { PortfolioAboutComponent } from './portfolio-about/portfolio-about.component';
import { PortfolioFeaturedProjectsComponent } from './portfolio-featured-projects/portfolio-featured-projects.component';
import { PortfolioProofStripComponent } from './portfolio-proof-strip/portfolio-proof-strip.component';
import { ProofFact } from './portfolio-proof-strip/proof-fact.model';
import { PortfolioCurrentRoleComponent } from './portfolio-current-role/portfolio-current-role.component';
import { PortfolioSkillsSummaryComponent } from './portfolio-skills-summary/portfolio-skills-summary.component';
import { PortfolioContactCtaComponent } from './portfolio-contact-cta/portfolio-contact-cta.component';
import { parseLocalDate } from '@shared/utils/parse-local-date.util';
import { getHeadlinePart } from '@shared/utils/get-headline-part.util';

const MAX_PINNED = 3;
const MAX_AWARDS = 2;

/** Skill level, out of 5, from which a skill is listed as expertise in structured data. */
const STRONG_SKILL_LEVEL = 4;

@Component({
  selector: 'app-portfolio-home',
  standalone: true,
  imports: [
    PortfolioHomeSkeletonComponent,
    PortfolioHeroComponent,
    PortfolioAboutComponent,
    PortfolioFeaturedProjectsComponent,
    PortfolioProofStripComponent,
    PortfolioCurrentRoleComponent,
    PortfolioSkillsSummaryComponent,
    PortfolioContactCtaComponent,
  ],
  templateUrl: './portfolio-home.component.html',
})
export class PortfolioHomeComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  private seoService = inject(SeoService);
  private translate = inject(TranslateService);

  pinnedProjects = computed(() =>
    this.data
      .projects()
      .filter((p) => p.is_pinned && !p.is_archived)
      .slice(0, MAX_PINNED),
  );

  /** The job held now. Experiences come newest first; one without dates is not a current job. */
  currentExperience = computed(
    () => this.data.experiences().find((e) => !e.end_date && e.start_date) ?? null,
  );

  currentCompany = computed(() => this.currentExperience()?.company ?? '');

  /** Start of the earliest recorded experience, personal projects included. */
  private firstExperienceStart = computed(() => {
    const starts = this.data
      .experiences()
      .flatMap((e) => (e.start_date ? [parseLocalDate(e.start_date).getTime()] : []));
    return starts.length > 0 ? new Date(Math.min(...starts)) : null;
  });

  yearsOfExperience = computed(() => {
    const start = this.firstExperienceStart();
    if (!start) return 0;
    return Math.max(1, Math.floor((Date.now() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000)));
  });

  proofFacts = computed<ProofFact[]>(() => [...this.awardFacts(), ...this.volumeFacts()]);

  /** Resolved job title: from translated headline or profile.job_title */
  profileJobTitle = computed(() => {
    const profile = this.data.profile();
    if (!profile) return '';
    const translation = this.data.getEntityTranslation(profile, 'headline');
    return translation || profile.job_title || '';
  });

  constructor() {
    whenDataReady(this.data, () => this.updateSeo());
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(): void {
    const profile = this.data.profile();
    const fullName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim();
    const jobTitle = this.profileJobTitle();
    const lang = this.translate.currentLang();
    const siteUrl = this.seoService.getSiteUrl();
    const title = [fullName, jobTitle].filter(Boolean).join(' — ');
    const intro = [fullName, jobTitle, profile?.city].filter(Boolean).join(', ');
    const description = this.translate.instant('seo.home.description');

    this.seoService.updateMeta({
      title: title || this.translate.instant('seo.home.title'),
      isFullTitle: !!title,
      description: intro ? `${intro}. ${description}` : description,
      url: siteUrl,
      locale: lang === 'es' ? 'es_ES' : 'en_US',
      author: fullName,
      keywords: this.translate.instant('seo.keywords.home'),
    });

    if (!profile || !fullName) return;
    this.seoService.setJsonLd([
      this.seoService.buildWebSiteSchema(fullName),
      this.seoService.buildProfilePageSchema({
        url: siteUrl,
        name: title,
        inLanguage: lang,
        person: this.seoService.buildPersonSchema({
          name: fullName,
          alternateName: profile.nickname,
          jobTitle,
          email: profile.email,
          image: this.data.avatarUrl(),
          city: profile.city,
          countryCode: profile.country_code,
          worksFor: this.data.experiences().find((experience) => !experience.end_date)?.company,
          knowsAbout: this.strongestSkillNames(),
          sameAs: [profile.linkedin_url, profile.github_url, profile.instagram_url].filter(
            (url): url is string => !!url,
          ),
        }),
      }),
    ]);
  }

  private strongestSkillNames(): string[] {
    return this.data
      .skillCategories()
      .filter((category) => category.code !== 'languages')
      .flatMap((category) => category.skills)
      .filter((skill) => skill.calculatedLevel >= STRONG_SKILL_LEVEL)
      .map((skill) => this.data.getEntityTranslation(skill, 'name'))
      .filter(Boolean);
  }

  private awardFacts(): ProofFact[] {
    return this.data
      .competitions()
      .map((competition) => ({
        icon: 'trophy' as const,
        value: getHeadlinePart(this.data.getEntityTranslation(competition, 'result')),
        detail: this.data.getEntityTranslation(competition, 'name').replace(/\s+[–—-]\s+/, ', '),
        link: ['competitions', competition.id],
      }))
      .filter((fact) => fact.value)
      .slice(0, MAX_AWARDS);
  }

  /** Counts below two say little and would need singular wording, so they are left out. */
  private volumeFacts(): ProofFact[] {
    const years = this.yearsOfExperience();
    const year = this.firstExperienceStart()?.getFullYear() ?? '';
    const projects = this.data.projects().length;
    return [
      { count: years, key: 'years', icon: 'calendar' as const, link: ['experience'] },
      { count: projects, key: 'projects', icon: 'projects' as const, link: ['projects'] },
    ]
      .filter(({ count }) => count > 1)
      .map(({ count, key, icon, link }) => ({
        icon,
        value: this.translate.instant(`portfolio.home.facts.${key}`, { count }),
        detail: this.translate.instant(`portfolio.home.facts.${key}Detail`, { year }),
        link,
      }));
  }
}
