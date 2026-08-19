import { Component, input, output, signal, computed, inject, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { MatIcon } from '@angular/material/icon';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { AnalyticsDashboardService } from '@core/services/analytics-dashboard.service';
import { UniqueVisitor, VisitorSessionDetail } from '@core/models';
import { ACTIVE_VISITOR_THRESHOLD_MS } from '@shared/config/analytics.config';
import {
  formatDuration,
  formatPagePath,
  getDayBucket,
  getDeviceIcon,
  getReferrerBadge,
  getCountryFlagEmoji,
} from '../analytics-utils';

/**
 * A run of visitors that share the same last-visit calendar day.
 * `bucket` is 'today' | 'yesterday' | an ISO date, or null when the current sort
 * order is not chronological and day headers would be misleading.
 */
interface VisitorDayGroup {
  bucket: string | null;
  lastVisit: string | null;
  visitors: UniqueVisitor[];
}

interface CampaignSummary {
  campaign: string;
  source: string | null;
  visitors: number;
  sessions: number;
  views: number;
}

@Component({
  selector: 'app-analytics-visitors-tab',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, TranslatePipe, MatIcon, PaginationComponent],
  templateUrl: './analytics-visitors-tab.component.html',
})
export class AnalyticsVisitorsTabComponent implements OnDestroy {
  private analyticsService = inject(AnalyticsDashboardService);

  /** Debounce timer for the visitor search box */
  private searchDebounce?: ReturnType<typeof setTimeout>;
  /** Monotonic token so a slow, stale loadVisitors() response can't overwrite a newer one */
  private loadToken = 0;
  private readonly searchDebounceMs = 300;

  /** Number of days for the time range */
  selectedDays = input.required<number>();

  /** Initial referrer filter value (set when navigating from referrers tab) */
  initialReferrer = input<string | null>(null);

  /** Emits when data changes require the parent to reload summary */
  reloadSummary = output<void>();

  /** Open full visitor detail page */
  openDetail = output<string>();

  // State
  visitors = signal<UniqueVisitor[]>([]);
  visitorsLoading = signal(false);
  visitorSearch = signal('');
  visitorFilterDevice = signal<string | null>(null);
  visitorFilterRecruiter = signal<boolean | null>(null);
  visitorFilterCountry = signal<string | null>(null);
  visitorFilterReferrer = signal<string | null>(null);
  visitorFilterCampaign = signal<string | null>(null);
  visitorSort = signal<string>('recent');
  visitorPage = signal(1);
  visitorPageSize = 10;
  showAllCampaigns = signal(false);
  expandedVisitor = signal<string | null>(null);
  expandedVisitorTab = signal<'history' | 'pages'>('history');
  deletingVisitor = signal<string | null>(null);
  confirmDeleteVisitor = signal<string | null>(null);

  availableCountries = computed(() => {
    const countries = new Set<string>();
    for (const v of this.visitors()) {
      if (v.country) countries.add(v.country);
    }
    return Array.from(countries).sort();
  });

  availableCampaigns = computed(() => {
    const campaigns = new Set<string>();
    for (const visitor of this.visitors()) {
      for (const attribution of visitor.attributions ?? []) {
        if (attribution.campaign) campaigns.add(attribution.campaign);
      }
    }
    return Array.from(campaigns).sort((a, b) => a.localeCompare(b));
  });

  campaignSummaries = computed<CampaignSummary[]>(() => {
    const summaries = new Map<string, CampaignSummary>();
    for (const visitor of this.visitors()) {
      for (const attribution of visitor.attributions ?? []) {
        if (!attribution.campaign) continue;
        const current = summaries.get(attribution.campaign) ?? {
          campaign: attribution.campaign,
          source: attribution.source,
          visitors: 0,
          sessions: 0,
          views: 0,
        };
        current.visitors += 1;
        current.sessions += visitor.total_sessions;
        current.views += visitor.total_page_views;
        summaries.set(attribution.campaign, current);
      }
    }
    return Array.from(summaries.values()).sort((a, b) => b.visitors - a.visitors);
  });

  visibleCampaignSummaries = computed(() =>
    this.showAllCampaigns() ? this.campaignSummaries() : this.campaignSummaries().slice(0, 6),
  );

  sortedVisitors = computed(() => {
    const list = [...this.visitors()];
    const sort = this.visitorSort();
    switch (sort) {
      case 'sessions':
        return list.sort((a, b) => b.total_sessions - a.total_sessions);
      case 'views':
        return list.sort((a, b) => b.total_page_views - a.total_page_views);
      case 'duration':
        return list.sort((a, b) => b.avg_session_duration - a.avg_session_duration);
      case 'country':
        return list.sort((a, b) => {
          const countryA = a.country?.trim() || '';
          const countryB = b.country?.trim() || '';
          if (!countryA && countryB) return 1;
          if (countryA && !countryB) return -1;
          return countryA.localeCompare(countryB);
        });
      case 'recent':
      default:
        return list.sort(
          (a, b) => new Date(b.last_visit).getTime() - new Date(a.last_visit).getTime(),
        );
    }
  });

  paginatedVisitors = computed(() => {
    const all = this.sortedVisitors();
    const start = (this.visitorPage() - 1) * this.visitorPageSize;
    return all.slice(start, start + this.visitorPageSize);
  });

  /**
   * Visitors split into calendar-day groups by last visit, so it is obvious at a
   * glance who came today vs. yesterday vs. earlier.
   *
   * Day headers are only meaningful while the list is in chronological order, so
   * for the other sort modes everything collapses into one unlabelled group
   * (each row still shows its own last-visit stamp).
   */
  visitorDayGroups = computed<VisitorDayGroup[]>(() => {
    const visitors = this.paginatedVisitors();

    if (this.visitorSort() !== 'recent') {
      return visitors.length ? [{ bucket: null, lastVisit: null, visitors }] : [];
    }

    const groups: VisitorDayGroup[] = [];
    for (const visitor of visitors) {
      const bucket = getDayBucket(visitor.last_visit);
      const current = groups.at(-1);
      if (current?.bucket === bucket) {
        current.visitors.push(visitor);
      } else {
        groups.push({ bucket, lastVisit: visitor.last_visit, visitors: [visitor] });
      }
    }
    return groups;
  });

  // Utility functions
  formatDuration = formatDuration;
  formatPagePath = formatPagePath;
  getDeviceIcon = getDeviceIcon;
  getReferrerBadge = getReferrerBadge;
  getCountryFlagEmoji = getCountryFlagEmoji;

  /**
   * Load visitors with current filters. Called by parent or internally.
   */
  async loadVisitors(): Promise<void> {
    const token = ++this.loadToken;
    this.visitorsLoading.set(true);
    this.visitorPage.set(1);
    try {
      const data = await this.analyticsService.getUniqueVisitors({
        days: this.selectedDays(),
        deviceType: this.visitorFilterDevice(),
        referrer: this.visitorFilterReferrer(),
        isRecruiter: this.visitorFilterRecruiter(),
        country: this.visitorFilterCountry(),
        search: this.visitorSearch() || null,
        campaign: this.visitorFilterCampaign(),
      });
      // Ignore stale responses from a superseded request
      if (token !== this.loadToken) return;
      this.visitors.set(data);
    } catch (err) {
      if (token !== this.loadToken) return;
      console.error('[Analytics] Error loading visitors:', err);
    } finally {
      if (token === this.loadToken) this.visitorsLoading.set(false);
    }
  }

  /**
   * Apply an external referrer filter and load visitors.
   */
  applyReferrerFilter(referrer: string): void {
    this.visitorFilterReferrer.set(referrer);
    this.loadVisitors();
  }

  onVisitorPageChange(page: number): void {
    this.visitorPage.set(page);
  }

  onVisitorSortChange(sort: string): void {
    this.visitorSort.set(sort);
    this.visitorPage.set(1);
  }

  onVisitorSearch(query: string): void {
    this.visitorSearch.set(query);
    if (this.searchDebounce) clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => {
      this.searchDebounce = undefined;
      this.loadVisitors();
    }, this.searchDebounceMs);
  }

  async onVisitorFilterChange(): Promise<void> {
    await this.loadVisitors();
  }

  clearVisitorFilters(): void {
    this.visitorSearch.set('');
    this.visitorFilterDevice.set(null);
    this.visitorFilterRecruiter.set(null);
    this.visitorFilterCountry.set(null);
    this.visitorFilterReferrer.set(null);
    this.visitorFilterCampaign.set(null);
    this.loadVisitors();
  }

  hasActiveVisitorFilters(): boolean {
    return !!(
      this.visitorSearch() ||
      this.visitorFilterDevice() ||
      this.visitorFilterRecruiter() !== null ||
      this.visitorFilterCountry() ||
      this.visitorFilterReferrer() ||
      this.visitorFilterCampaign()
    );
  }

  toggleVisitorExpand(hash: string): void {
    if (this.expandedVisitor() === hash) {
      this.expandedVisitor.set(null);
    } else {
      this.expandedVisitor.set(hash);
      this.expandedVisitorTab.set('history');
    }
  }

  setVisitorDetailTab(tab: 'history' | 'pages'): void {
    this.expandedVisitorTab.set(tab);
  }

  getSessionTotalDuration(session: VisitorSessionDetail): number {
    return session.session_duration || 0;
  }

  formatAttribution(attribution: {
    source: string | null;
    medium: string | null;
    campaign: string | null;
    content: string | null;
  }): string {
    return [attribution.campaign, attribution.source, attribution.medium, attribution.content]
      .filter(Boolean)
      .join(' · ');
  }

  isSessionActive(session: VisitorSessionDetail): boolean {
    if (!session.last_seen_at) return false;
    const lastSeen = new Date(session.last_seen_at).getTime();
    return Date.now() - lastSeen < ACTIVE_VISITOR_THRESHOLD_MS;
  }

  openVisitorDetail(visitorHash: string, event: Event): void {
    event.stopPropagation();
    this.openDetail.emit(visitorHash);
  }

  showDeleteConfirm(visitorHash: string, event: Event): void {
    event.stopPropagation();
    this.confirmDeleteVisitor.set(visitorHash);
  }

  cancelDelete(event: Event): void {
    event.stopPropagation();
    this.confirmDeleteVisitor.set(null);
  }

  async deleteVisitor(visitorHash: string, event: Event): Promise<void> {
    event.stopPropagation();
    this.deletingVisitor.set(visitorHash);
    try {
      const success = await this.analyticsService.deleteVisitor(visitorHash);
      if (success) {
        this.visitors.update((v) => v.filter((vis) => vis.visitor_hash !== visitorHash));
        this.clampVisitorPage();
        this.confirmDeleteVisitor.set(null);
        this.reloadSummary.emit();
      }
    } catch (err) {
      console.error('[Analytics] Error deleting visitor:', err);
    } finally {
      this.deletingVisitor.set(null);
    }
  }

  private clampVisitorPage(): void {
    const maxPage = Math.max(1, Math.ceil(this.sortedVisitors().length / this.visitorPageSize));
    if (this.visitorPage() > maxPage) this.visitorPage.set(maxPage);
  }

  ngOnDestroy(): void {
    if (this.searchDebounce) clearTimeout(this.searchDebounce);
  }
}
