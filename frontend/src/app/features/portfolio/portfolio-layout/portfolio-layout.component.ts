import {
  Component,
  OnInit,
  OnDestroy,
  HostListener,
  ViewEncapsulation,
  computed,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule, Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { ThemeService } from '@core/services/theme.service';
import { AnalyticsTrackingService } from '@core/services/analytics-tracking.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { LanguageSelectorComponent } from '@shared/components/language-selector/language-selector.component';
import { LineIconComponent } from '@shared/components/line-icon';
import { ThemeToggleComponent } from '@shared/components/theme-toggle/theme-toggle.component';
import { APP_NAME } from '@shared/config/app_name';
import { DisclosureDirective } from '@shared/directives/disclosure.directive';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { CvService } from '../services/cv.service';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { PortfolioCvMenuComponent } from './portfolio-cv-menu/portfolio-cv-menu.component';
import { PortfolioPaletteHostComponent } from './portfolio-palette/portfolio-palette-host.component';
import { PortfolioPaletteTriggerComponent } from './portfolio-palette/portfolio-palette-trigger.component';
import { PortfolioNavbarComponent } from './portfolio-navbar/portfolio-navbar.component';
import { PortfolioMobileMenuComponent } from './portfolio-mobile-menu/portfolio-mobile-menu.component';
import { PortfolioFooterComponent } from './portfolio-footer/portfolio-footer.component';
import { ScrollProgressComponent } from '@shared/components/scroll-progress/scroll-progress.component';
import { WebVitalsService } from '@core/services/web-vitals.service';

@Component({
  selector: 'app-portfolio-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TranslatePipe,
    LanguageSelectorComponent,
    ThemeToggleComponent,
    PortfolioNavbarComponent,
    PortfolioMobileMenuComponent,
    PortfolioFooterComponent,
    ScrollProgressComponent,
    DisclosureDirective,
    LineIconComponent,
    PortfolioCvMenuComponent,
    PortfolioPaletteHostComponent,
    PortfolioPaletteTriggerComponent,
    TrackInterestDirective,
  ],
  templateUrl: './portfolio-layout.component.html',
  styleUrl: './portfolio-layout.component.css',
  encapsulation: ViewEncapsulation.None,
})
export class PortfolioLayoutComponent implements OnInit, OnDestroy {
  protected data = inject(PortfolioDataService);
  protected cv = inject(CvService);
  private webVitals = inject(WebVitalsService);
  // Theme service injected to ensure initialization
  protected themeService = inject(ThemeService);
  private analytics = inject(AnalyticsTrackingService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private platformId = inject(PLATFORM_ID);
  private routerSub?: Subscription;

  currentYear = new Date().getFullYear();

  /** Known before the profile loads, so the brand does not change width when it does. */
  protected brandName = computed(() => this.data.profile()?.nickname || APP_NAME);

  protected footerDisplayName = computed(() => {
    const profile = this.data.profile();
    if (profile?.nickname) {
      return profile.nickname + '@dev:~$';
    }
    return ((profile?.first_name || '') + ' ' + (profile?.last_name || '')).trim();
  });

  async ngOnInit(): Promise<void> {
    await this.data.initialize();
    this.webVitals.init();

    // Initialize analytics only in browser (not during SSR)
    if (isPlatformBrowser(this.platformId)) {
      // Capture ref/utm_source from query params via Angular router (reliable even after SSR redirects)
      const queryParams = this.route.snapshot.queryParams;
      const ref = queryParams['ref'] || queryParams['utm_source'] || null;
      await this.analytics.initSession(ref);
      await this.analytics.trackPageView(this.router.url, document?.title);

      // Setup visibility/pagehide listeners for reliable duration tracking on mobile
      this.analytics.setupPageLifecycleListeners();

      // Track subsequent route navigations
      this.routerSub = this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe((event) => {
          this.analytics.trackPageView(event.urlAfterRedirects, document?.title);
        });
    }
  }

  /** A plain fragment link would resolve against <base href> and leave the current page. */
  skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  @HostListener('window:beforeunload')
  onBeforeUnload(): void {
    this.analytics.finalizeSession();
  }

  ngOnDestroy(): void {
    this.analytics.finalizeSession();
    this.routerSub?.unsubscribe();
  }
}
