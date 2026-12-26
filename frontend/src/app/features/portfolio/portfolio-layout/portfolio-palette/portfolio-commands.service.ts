import { Injectable, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AVAILABLE_THEMES } from '@core/services/theme.constants';
import { AnalyticsTrackingService } from '@core/services/analytics-tracking.service';
import { InterestElementType } from '@core/models/entities/analytics.model';
import { ThemeService } from '@core/services/theme.service';
import { ToastService } from '@core/services/toast.service';
import { TranslateService } from '@core/services/translate.service';
import { Document, SourceType } from '@core/models';
import { CommandPaletteItem } from '@shared/components/command-palette';
import { APP_LANGUAGES } from '@shared/config/app-languages.constants';
import { THEME_ICONS } from '@shared/config/theme-icons.constants';
import { CvService } from '../../services/cv.service';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { PORTFOLIO_NAV_LINKS } from '../portfolio-nav-links.constants';

/** Everything the palette can do on the portfolio, rebuilt when the data or language changes. */
@Injectable()
export class PortfolioCommands {
  private readonly data = inject(PortfolioDataService);
  private readonly cv = inject(CvService);
  private readonly translate = inject(TranslateService);
  private readonly themeService = inject(ThemeService);
  private readonly toast = inject(ToastService);
  private readonly analytics = inject(AnalyticsTrackingService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly items = computed<CommandPaletteItem[]>(() => [
    ...this.contactCommands(),
    ...this.pageCommands(),
    ...this.projectCommands(),
    ...this.experienceCommands(),
    ...this.skillCommands(),
    ...this.languageCommands(),
    ...this.themeCommands(),
  ]);

  private contactCommands(): CommandPaletteItem[] {
    const profile = this.data.profile();
    const [preferred, ...otherCvs] = this.cvCommands();
    const commands: CommandPaletteItem[] = [
      ...(preferred ? [preferred] : []),
      {
        id: 'contact',
        group: 'actions',
        label: this.text('contact'),
        icon: 'mail',
        keywords: [this.text('keywords.contact')],
        command: 'cd ~/contact',
        suggested: true,
        run: () => {
          this.trackClick('cta', 'contact', 'Contact');
          this.go('contact');
        },
      },
    ];

    if (profile?.email) {
      const email = profile.email;
      commands.push({
        id: 'copy-email',
        group: 'actions',
        label: this.text('copyEmail'),
        detail: email,
        icon: 'copy',
        keywords: [this.text('keywords.contact')],
        command: 'copy email',
        suggested: true,
        run: () => this.copyEmail(email),
      });
    }

    const profileLinks = [
      { id: 'linkedin', name: 'LinkedIn', url: profile?.linkedin_url },
      { id: 'github', name: 'GitHub', url: profile?.github_url },
    ];
    for (const { id, name, url } of profileLinks) {
      if (!url) continue;
      commands.push({
        id,
        group: 'actions',
        label: this.text('openProfile', { name }),
        icon: 'external',
        command: `open ${id}`,
        suggested: true,
        run: () => this.openTab(url),
      });
    }

    return [...commands, ...otherCvs];
  }

  /** Downloads come before views, both with the visitor's language first. */
  private cvCommands(): CommandPaletteItem[] {
    const documents = this.cv.documents();
    const keywords = [this.text('keywords.cv')];
    // The language leads because narrow screens cut the end off.
    const describe = (cv: Document) =>
      [cv.language?.name, this.cv.label(cv)].filter(Boolean).join(', ');

    const downloads = documents.map((cv, index): CommandPaletteItem => ({
      id: `cv-download-${cv.id}`,
      group: 'actions',
      label: this.text('downloadCv'),
      detail: describe(cv),
      icon: 'download',
      keywords,
      command: `get ${cv.file_name ?? 'cv'}`,
      suggested: index === 0,
      run: () => {
        this.trackClick('cta', 'cv', 'CV');
        return this.cv.download(cv);
      },
    }));

    const views = documents.map((cv): CommandPaletteItem => ({
      id: `cv-view-${cv.id}`,
      group: 'actions',
      label: this.text('viewCv'),
      detail: describe(cv),
      icon: 'eye',
      keywords,
      command: `open ${cv.file_name ?? 'cv'}`,
      run: () => {
        this.trackClick('cta', 'cv', 'CV');
        this.openTab(cv.url);
      },
    }));

    return [...downloads, ...views];
  }

  private pageCommands(): CommandPaletteItem[] {
    const home: CommandPaletteItem = {
      id: 'page-home',
      group: 'pages',
      label: this.translate.instant('portfolio.nav.home'),
      icon: 'home',
      keywords: [this.text('keywords.home')],
      command: 'cd ~',
      run: () => this.go('./'),
    };
    const pages = PORTFOLIO_NAV_LINKS.map((link): CommandPaletteItem => ({
      id: `page-${link.path}`,
      group: 'pages',
      label: this.translate.instant(link.labelKey),
      icon: link.icon,
      keywords: [this.text(`keywords.${link.path}`)],
      command: `cd ~/${link.path}`,
      suggested: link.isPrimary,
      run: () => this.go(link.path),
    }));
    return [home, ...pages];
  }

  private projectCommands(): CommandPaletteItem[] {
    return this.data.projects().map((project) => {
      const title = this.data.getEntityTranslation(project, 'title');
      return {
        id: `project-${project.id}`,
        group: 'projects',
        label: title,
        icon: 'projects',
        tags: this.skillNames('project', project.id),
        keywords: project.translations?.map((translation) => translation.title),
        command: `open projects/${project.id}`,
        run: () => {
          this.trackClick('project', project.id, title);
          this.go('projects', project.id);
        },
      };
    });
  }

  private experienceCommands(): CommandPaletteItem[] {
    return this.data.experiences().map((experience) => {
      const role = this.data.getEntityTranslation(experience, 'role');
      return {
        id: `experience-${experience.id}`,
        group: 'experience',
        label: `${role}, ${experience.company}`,
        icon: 'briefcase',
        tags: this.skillNames('experience', experience.id),
        keywords: experience.translations?.map((translation) => translation.role),
        command: `open experience/${experience.id}`,
        run: () => {
          this.trackClick('experience', experience.id, role);
          this.go('experience', experience.id);
        },
      };
    });
  }

  private skillCommands(): CommandPaletteItem[] {
    return this.data.skillCategories().flatMap((category) =>
      category.skills.map((skill): CommandPaletteItem => {
        const name = this.data.getEntityTranslation(skill, 'name');
        return {
          id: `skill-${skill.id}`,
          group: 'skills',
          label: name,
          detail: this.data.getCategoryName(category),
          icon: 'skills',
          keywords: skill.translations?.map((translation) => translation.name),
          command: `grep "${name}" ~/skills`,
          run: () => {
            this.trackClick('skill', skill.id, name);
            this.go('skills');
          },
        };
      }),
    );
  }

  private languageCommands(): CommandPaletteItem[] {
    return APP_LANGUAGES.filter(({ code }) => code !== this.translate.currentLang()).map(
      ({ code, name }): CommandPaletteItem => ({
        id: `language-${code}`,
        group: 'preferences',
        label: this.text('switchLanguage', { name }),
        icon: 'globe',
        keywords: [this.text('keywords.language')],
        command: `lang ${code}`,
        suggested: true,
        run: () => this.translate.setLanguage(code),
      }),
    );
  }

  private themeCommands(): CommandPaletteItem[] {
    return AVAILABLE_THEMES.filter(({ id }) => id !== this.themeService.currentTheme()).map(
      (theme): CommandPaletteItem => ({
        id: `theme-${theme.id}`,
        group: 'preferences',
        label: this.text('switchTheme', { name: this.translate.instant(theme.nameKey) }),
        icon: THEME_ICONS[theme.iconType],
        keywords: [this.text('keywords.theme')],
        command: `theme ${theme.id}`,
        run: () => this.themeService.setTheme(theme.id),
      }),
    );
  }

  private skillNames(sourceType: SourceType, sourceId: number): string[] {
    return this.data
      .getSkillUsages(sourceType, sourceId)
      .map((usage) => this.data.getSkillName(usage))
      .filter(Boolean);
  }

  private async copyEmail(email: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(email);
      this.toast.success(this.text('emailCopied', { email }));
    } catch {
      // Without clipboard access the address itself is the useful part.
      this.toast.info(email);
    }
  }

  /** Counts a palette selection like a click on the matching element of the page. */
  private trackClick(type: InterestElementType, key: string | number, label: string): void {
    this.analytics.trackElementEngagement({
      pagePath: window.location.pathname,
      elementType: type,
      elementKey: String(key),
      elementLabel: label,
      hoverMs: 0,
      visibleMs: 0,
      clickCount: 1,
    });
  }

  private go(...path: (string | number)[]): void {
    void this.router.navigate(path, { relativeTo: this.route });
  }

  private openTab(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  private text(key: string, params?: Record<string, string>): string {
    return this.translate.instant(`portfolio.palette.${key}`, params);
  }
}
