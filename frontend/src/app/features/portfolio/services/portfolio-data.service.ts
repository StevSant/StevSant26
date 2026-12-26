import {
  ApplicationRef,
  Injectable,
  PLATFORM_ID,
  TransferState,
  computed,
  inject,
  makeStateKey,
  signal,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { LanguageService } from '@core/services/language.service';
import {
  Profile,
  Project,
  Experience,
  Education,
  Competition,
  Event,
  Skill,
  SkillCategory,
  SkillCategoryTranslation,
  SkillUsage,
  Image,
  Document,
  ContentSection,
  SourceType,
  getTranslation,
} from '@core/models';
import { parseLocalDate } from '@shared/utils/parse-local-date.util';
import { countMonthsBetween } from '@shared/utils/count-months-between.util';
import { EMPTY_PORTFOLIO_DATASET } from './empty-portfolio-dataset.const';
import { PortfolioDatasetLoader } from './portfolio-dataset-loader.service';
import { PortfolioDataset } from './portfolio-dataset.model';
import { pruneDatasetForPath } from './prune-dataset-for-path.util';
import { reconcileRows } from './reconcile-rows.util';

export interface SkillWithLevel extends Skill {
  calculatedLevel: number;
  categoryName?: string;
}

export interface SkillCategoryWithSkills extends SkillCategory {
  code?: string;
  skills: SkillWithLevel[];
}

const DATASET_STATE_KEY = makeStateKey<PortfolioDataset>('portfolio-dataset');

@Injectable({ providedIn: 'root' })
export class PortfolioDataService {
  private loader = inject(PortfolioDatasetLoader);
  private languageService = inject(LanguageService);
  private transferState = inject(TransferState);
  private appRef = inject(ApplicationRef);
  private document = inject(DOCUMENT);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private initializing?: Promise<void>;
  private dataset = signal<PortfolioDataset>(EMPTY_PORTFOLIO_DATASET);

  loading = signal(true);
  /**
   * False while only the prerendered snapshot is available: content created after the last deploy
   * and other pages' content sections are still missing until the live data arrives.
   */
  isComplete = signal(false);
  /** The browser had no prerendered data to fall back on and some tables never loaded. */
  hasLoadFailed = signal(false);

  profile = computed<Profile | null>(() => this.dataset().profiles[0] ?? null);
  avatarUrl = computed(() => this.firstImageUrlOfType('profile'));
  bannerUrl = computed(() => this.firstImageUrlOfType('profile_banner'));
  /** All projects including sub-projects */
  private allProjects = computed(() => this.dataset().projects);
  /** Only parent/standalone projects (parent_project_id === null) */
  projects = computed(() => this.allProjects().filter((p) => p.parent_project_id == null));
  experiences = computed(() => this.dataset().experiences);
  educations = computed(() => this.dataset().educations);
  competitions = computed(() => this.dataset().competitions);
  events = computed(() => this.dataset().events);
  private images = computed(() => this.dataset().images);
  private documents = computed(() => this.dataset().documents);
  private contentSections = computed(() => this.dataset().contentSections);
  private skills = computed(() => this.dataset().skills);
  private skillUsages = computed(() => this.dataset().skillUsages);
  skillCategories = computed(() => this.buildSkillCategories());
  cvDocuments = computed(() =>
    this.documents().filter((d) => (d.source_type as string) === 'profile'),
  );

  /** Map: "sourceType:sourceId" → ALL images for that entity, lowest position first */
  private allImagesMap = computed(() =>
    this.groupByEntity(this.images(), (img) => [img.source_type, img.source_id]),
  );
  /** Map: "sourceType:sourceId" → skill usages with skill data */
  private skillUsageMap = computed(() => {
    const skillById = new Map(this.skills().map((skill) => [skill.id, skill]));
    const usages = this.skillUsages()
      .filter((usage) => !usage.is_archived)
      .map((usage): SkillUsage => ({ ...usage, skill: skillById.get(usage.skill_id) }));
    return this.groupByEntity(usages, (usage) => [usage.source_type, usage.source_id]);
  });
  /** Map: "sourceType:sourceId" → content sections */
  private contentSectionMap = computed(() =>
    this.groupByEntity(this.contentSections(), (s) => [s.entity_type, s.entity_id]),
  );
  /** Map: "sourceType:sourceId" → documents */
  private documentMap = computed(() =>
    this.groupByEntity(this.documents(), (d) => [d.source_type, d.source_id]),
  );

  currentLang = computed(() => this.languageService.currentLanguageCode());

  constructor() {
    this.restorePrerenderedDataset();
  }

  /**
   * Makes portfolio data available. Resolves at once on a prerendered page, whose embedded data is
   * then refreshed in the background so edits made since the last deploy still show up.
   */
  initialize(): Promise<void> {
    this.initializing ??= this.isBrowser ? this.initializeInBrowser() : this.loadForPrerender();
    return this.initializing;
  }

  private async initializeInBrowser(): Promise<void> {
    if (this.loading()) return this.loadWithoutFallback();
    // Refresh only once hydrated, so new rows never compete with DOM that is still being claimed.
    void this.appRef.whenStable().then(() => this.loadLiveData());
  }

  /** Loads everything again after `hasLoadFailed`. */
  retryLoad(): Promise<void> {
    this.loading.set(true);
    return this.loadWithoutFallback();
  }

  private async loadWithoutFallback(): Promise<void> {
    this.hasLoadFailed.set(false);
    await this.loadLiveData();
    this.hasLoadFailed.set(!this.isComplete());
    this.loading.set(false);
  }

  private async loadForPrerender(): Promise<void> {
    const dataset = await this.loader.loadForPrerender();
    this.dataset.set(dataset);
    this.isComplete.set(true);
    this.loading.set(false);
    this.transferState.onSerialize(DATASET_STATE_KEY, () =>
      pruneDatasetForPath(dataset, this.document.location.pathname),
    );
  }

  private restorePrerenderedDataset(): void {
    if (!this.isBrowser) return;
    const prerendered = this.transferState.get(DATASET_STATE_KEY, null);
    if (!prerendered) return;
    this.transferState.remove(DATASET_STATE_KEY);
    this.dataset.set(prerendered);
    this.loading.set(false);
  }

  private async loadLiveData(): Promise<void> {
    const live = await this.loader.load();
    this.dataset.update((current) => ({
      profiles: reconcileRows(current.profiles, live.profiles ?? current.profiles),
      projects: reconcileRows(current.projects, live.projects ?? current.projects),
      experiences: reconcileRows(current.experiences, live.experiences ?? current.experiences),
      educations: reconcileRows(current.educations, live.educations ?? current.educations),
      competitions: reconcileRows(current.competitions, live.competitions ?? current.competitions),
      events: reconcileRows(current.events, live.events ?? current.events),
      skills: reconcileRows(current.skills, live.skills ?? current.skills),
      skillUsages: reconcileRows(current.skillUsages, live.skillUsages ?? current.skillUsages),
      images: reconcileRows(current.images, live.images ?? current.images),
      contentSections: reconcileRows(
        current.contentSections,
        live.contentSections ?? current.contentSections,
      ),
      documents: reconcileRows(current.documents, live.documents ?? current.documents),
    }));
    const isFullyLoaded = Object.keys(live).length === Object.keys(EMPTY_PORTFOLIO_DATASET).length;
    this.isComplete.set(isFullyLoaded);
  }

  private firstImageUrlOfType(sourceType: string): string | null {
    return this.images().find((img) => (img.source_type as string) === sourceType)?.url ?? null;
  }

  private groupByEntity<T>(
    rows: T[],
    entityOf: (row: T) => [string | null | undefined, number | null | undefined],
  ): Map<string, T[]> {
    const groups = new Map<string, T[]>();
    for (const row of rows) {
      const [type, id] = entityOf(row);
      if (!type || id == null) continue;
      const key = `${type}:${id}`;
      const group = groups.get(key);
      if (group) group.push(row);
      else groups.set(key, [row]);
    }
    return groups;
  }

  private buildSkillCategories(): SkillCategoryWithSkills[] {
    const levelMap = new Map<number, number>();
    for (const usage of this.skillUsages()) {
      if (usage.level) {
        const current = levelMap.get(usage.skill_id) ?? 0;
        levelMap.set(usage.skill_id, Math.max(current, usage.level));
      }
    }

    const categoryMap = new Map<number | null, SkillCategoryWithSkills>();

    for (const skill of this.skills() as any[]) {
      if (skill.is_archived) continue;
      const categoryId = skill.skill_category_id || null;
      const usageLevel = levelMap.get(skill.id) ?? 0;
      const predefinedLevel = skill.predefined_level ?? 0;
      const calculatedLevel = Math.max(usageLevel, predefinedLevel);
      const hasUsages = usageLevel > 0;
      const isLanguage = skill.category?.code === 'languages';

      // Hide skills that have no usage in any project and no predefined level
      if (calculatedLevel === 0 && !isLanguage) continue;
      if (!hasUsages && !predefinedLevel && !isLanguage) continue;

      const skillWithLevel: SkillWithLevel = {
        ...skill,
        calculatedLevel,
        categoryName: skill.category
          ? getTranslation<SkillCategoryTranslation>(
              skill.category.translations,
              this.currentLang(),
            )?.name
          : undefined,
      };

      if (!categoryMap.has(categoryId)) {
        const category = skill.category || {
          id: 0,
          name: 'Uncategorized',
          translations: [],
        };
        categoryMap.set(categoryId, {
          ...category,
          skills: [],
        });
      }

      categoryMap.get(categoryId)!.skills.push(skillWithLevel);
    }

    for (const category of categoryMap.values()) {
      category.skills.sort((a, b) => b.calculatedLevel - a.calculatedLevel);
    }

    // Remove empty categories (all skills were filtered out)
    for (const [key, category] of categoryMap.entries()) {
      if (category.skills.length === 0) categoryMap.delete(key);
    }

    // Sort categories by position to maintain consistent display order
    return Array.from(categoryMap.values()).sort(
      (a, b) => (a.position ?? 999) - (b.position ?? 999),
    );
  }

  // Helper methods
  getEntityTranslation(entity: any, field: string): string {
    const translation = getTranslation(entity.translations, this.currentLang());
    return (translation as any)?.[field] || '';
  }

  getProfileBio(): string {
    const p = this.profile();
    if (!p) return '';
    const translation = getTranslation(p.translations, this.currentLang());
    const about = translation?.about || '';
    // Convert double newlines to paragraph breaks and single newlines to <br>
    return this.formatTextToHtml(about);
  }

  /**
   * Converts plain text with newlines to HTML with proper paragraph/line break formatting
   */
  private formatTextToHtml(text: string): string {
    if (!text) return '';

    // Split by double newlines (paragraphs)
    const paragraphs = text.split(/\n\n+/);

    if (paragraphs.length > 1) {
      // Multiple paragraphs: wrap each in <p> tags with margin
      return paragraphs
        .map(
          (p, i) =>
            `<p style="margin-bottom: ${i < paragraphs.length - 1 ? '1.5rem' : '0'}">${p.replace(/\n/g, '<br>')}</p>`,
        )
        .join('');
    } else {
      // Single paragraph: just convert newlines to <br>
      return text.replace(/\n/g, '<br>');
    }
  }

  getCategoryName(category: SkillCategoryWithSkills): string {
    const translation = getTranslation(category.translations as any[], this.currentLang());
    return (translation as any)?.name || 'Other';
  }

  getStarArray(level: number): boolean[] {
    return Array(5)
      .fill(false)
      .map((_, i) => i < level);
  }

  formatDateRange(startDate: string | null, endDate: string | null): string {
    if (!startDate) return '';
    const locale = this.currentLang() === 'es' ? 'es-ES' : 'en-US';
    const start = parseLocalDate(startDate).toLocaleDateString(locale, {
      month: 'short',
      year: 'numeric',
    });
    if (!endDate) {
      const present = this.currentLang() === 'es' ? 'Presente' : 'Present';
      return `${start} - ${present}`;
    }
    return `${start} - ${parseLocalDate(endDate).toLocaleDateString(locale, { month: 'short', year: 'numeric' })}`;
  }

  /** Human duration of a date span, e.g. "3 meses" or "2y 10m". Open spans run to today. */
  formatDuration(startDate: string | null, endDate: string | null): string {
    if (!startDate) return '';
    const start = parseLocalDate(startDate);
    const end = endDate ? parseLocalDate(endDate) : new Date();
    const months = Math.max(1, countMonthsBetween(start, end));
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const lang = this.currentLang();

    if (years > 0 && remainingMonths > 0) {
      return lang === 'es' ? `${years}a ${remainingMonths}m` : `${years}y ${remainingMonths}m`;
    }
    if (years > 0) {
      return lang === 'es'
        ? `${years} ${years === 1 ? 'año' : 'años'}`
        : `${years} ${years === 1 ? 'year' : 'years'}`;
    }
    return lang === 'es'
      ? `${remainingMonths} ${remainingMonths === 1 ? 'mes' : 'meses'}`
      : `${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`;
  }

  /** Every role held at one company, newest first — the company's career path. */
  getExperiencesByCompany(company: string): Experience[] {
    return this.experiences()
      .filter((e) => e.company === company)
      .sort((a, b) => {
        const aStart = a.start_date ? parseLocalDate(a.start_date).getTime() : 0;
        const bStart = b.start_date ? parseLocalDate(b.start_date).getTime() : 0;
        return bStart - aStart;
      });
  }

  /** Get the first image URL for an entity */
  getFirstImageUrl(sourceType: SourceType, sourceId: number): string | null {
    return this.getAllImages(sourceType, sourceId)[0]?.url ?? null;
  }

  /** Get ALL images for an entity */
  getAllImages(sourceType: SourceType, sourceId: number): Image[] {
    return this.allImagesMap().get(`${sourceType}:${sourceId}`) ?? [];
  }

  /** Find a project by ID (searches all projects including sub-projects) */
  getProjectById(id: number): Project | undefined {
    return this.allProjects().find((p) => p.id === id);
  }

  /** Get sub-projects for a parent project */
  getSubProjects(parentId: number): Project[] {
    return this.allProjects().filter((p) => p.parent_project_id === parentId);
  }

  /** Get projects linked to a source entity (e.g., competition, event, experience) */
  getProjectsBySource(sourceType: SourceType, sourceId: number): Project[] {
    // Handle DB inconsistency: competitions table uses plural 'competitions' as source_type
    const possibleTypes: string[] = [sourceType];
    if (sourceType === 'competition') possibleTypes.push('competitions');

    return this.allProjects().filter(
      (p) =>
        possibleTypes.includes(p.source_type as string) &&
        p.source_id === sourceId &&
        !p.is_archived,
    );
  }

  /** Find an experience by ID */
  getExperienceById(id: number): Experience | undefined {
    return this.experiences().find((e) => e.id === id);
  }

  /** Find a competition by ID */
  getCompetitionById(id: number): Competition | undefined {
    return this.competitions().find((c) => c.id === id);
  }

  /** Find an event by ID */
  getEventById(id: number): Event | undefined {
    return this.events().find((e) => e.id === id);
  }

  /** Get skill usages for an entity */
  getSkillUsages(sourceType: SourceType, sourceId: number): SkillUsage[] {
    return this.skillUsageMap().get(`${sourceType}:${sourceId}`) ?? [];
  }

  /** Get content sections for an entity */
  getContentSections(sourceType: SourceType, sourceId: number): ContentSection[] {
    return this.contentSectionMap().get(`${sourceType}:${sourceId}`) ?? [];
  }

  /** Get documents for an entity */
  getDocuments(sourceType: SourceType, sourceId: number): Document[] {
    return this.documentMap().get(`${sourceType}:${sourceId}`) ?? [];
  }

  /** Get translated label for a document (falls back to doc.label or file_name) */
  getDocumentLabel(doc: Document): string {
    const translation = getTranslation(doc.translations ?? [], this.currentLang());
    return translation?.label || doc.label || doc.file_name || '';
  }

  /** Get translated description for a document */
  getDocumentDescription(doc: Document): string {
    const translation = getTranslation(doc.translations ?? [], this.currentLang());
    return translation?.description || '';
  }

  /** Get translated content section title */
  getSectionTitle(section: ContentSection): string {
    const translation = getTranslation(section.translations as any[], this.currentLang());
    return (translation as any)?.title || '';
  }

  /** Get translated content section body */
  getSectionBody(section: ContentSection): string {
    const translation = getTranslation(section.translations as any[], this.currentLang());
    return (translation as any)?.body || '';
  }

  /** Get translated skill name from a SkillUsage */
  getSkillName(usage: SkillUsage): string {
    if (!usage.skill) return '';
    const translation = getTranslation(usage.skill.translations as any[], this.currentLang());
    return (translation as any)?.name || '';
  }

  /** Get the icon_url from a SkillUsage's skill */
  getSkillIconUrl(usage: SkillUsage): string | null {
    return usage.skill?.icon_url ?? null;
  }

  /** Get all unique skill names used by a specific source type */
  getAllSkillNamesBySourceType(sourceType: SourceType): string[] {
    const names = new Set<string>();
    for (const [key, usages] of this.skillUsageMap().entries()) {
      if (key.startsWith(`${sourceType}:`)) {
        for (const usage of usages) {
          const name = this.getSkillName(usage);
          if (name) names.add(name);
        }
      }
    }
    return Array.from(names).sort();
  }

  /** Get skill names grouped by category, filtered to only a specific source type */
  getGroupedSkillNamesBySourceType(
    sourceType: SourceType,
  ): { category: string; names: string[] }[] {
    const usedNames = new Set(this.getAllSkillNamesBySourceType(sourceType));
    if (usedNames.size === 0) return [];

    const groups: { category: string; names: string[] }[] = [];

    for (const cat of this.skillCategories()) {
      const categoryName = this.getCategoryName(cat);
      const names: string[] = [];
      for (const skill of cat.skills) {
        const translation = getTranslation(skill.translations as any[], this.currentLang());
        const skillName = (translation as any)?.name;
        if (skillName && usedNames.has(skillName)) {
          names.push(skillName);
          usedNames.delete(skillName);
        }
      }
      if (names.length > 0) {
        groups.push({ category: categoryName, names: names.sort() });
      }
    }

    if (usedNames.size > 0) {
      groups.push({ category: 'Other', names: Array.from(usedNames).sort() });
    }

    return groups;
  }
}
