import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { MatIcon } from '@angular/material/icon';
import { AnalyticsDashboardService } from '@core/services/analytics-dashboard.service';
import {
  SessionPageView,
  VisitorDetail,
  VisitorInterest,
  VisitorSessionDetail,
} from '@core/models/entities/analytics.model';
import {
  ACTIVE_VISITOR_THRESHOLD_MS,
  JOURNEY_REPLAY_STEP_CAP_MS,
  JOURNEY_REPLAY_STEP_MIN_MS,
} from '@shared/config/analytics.config';
import {
  formatDuration,
  formatPagePath,
  getDeviceIcon,
  getCountryFlagEmoji,
} from '../analytics-utils';

@Component({
  selector: 'app-analytics-visitor-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterModule, TranslatePipe, MatIcon],
  templateUrl: './analytics-visitor-detail.component.html',
})
export class AnalyticsVisitorDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private analytics = inject(AnalyticsDashboardService);

  detail = signal<VisitorDetail | null>(null);
  loading = signal(true);
  notFound = signal(false);

  replayIndex = signal(-1);
  replaying = signal(false);
  private replayTimer: ReturnType<typeof setTimeout> | null = null;
  private liveChannel: { unsubscribe: () => void } | null = null;
  private refreshDebounce: ReturnType<typeof setTimeout> | null = null;

  getDeviceIcon = getDeviceIcon;
  getCountryFlagEmoji = getCountryFlagEmoji;
  formatDuration = formatDuration;
  formatPagePath = formatPagePath;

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

  journeyPages = computed(() => {
    const sessions = this.detail()?.session_history ?? [];
    const pages: (SessionPageView & { sessionId: string })[] = [];
    // Oldest session first for chronological journey
    const ordered = [...sessions].sort(
      (a, b) => new Date(a.started_at).getTime() - new Date(b.started_at).getTime(),
    );
    for (const session of ordered) {
      for (const page of session.pages ?? []) {
        pages.push({ ...page, sessionId: session.id });
      }
    }
    return pages;
  });

  interestsByType = computed(() => {
    const interests = this.detail()?.interests ?? [];
    const groups = new Map<string, VisitorInterest[]>();
    for (const interest of interests) {
      const list = groups.get(interest.element_type) ?? [];
      list.push(interest);
      groups.set(interest.element_type, list);
    }
    return Array.from(groups.entries()).map(([type, items]) => ({ type, items }));
  });

  async ngOnInit(): Promise<void> {
    const hash = this.route.snapshot.paramMap.get('visitorHash');
    if (!hash) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }
    await this.loadDetail(hash);
  }

  ngOnDestroy(): void {
    this.stopReplay();
    this.teardownLive();
    if (this.refreshDebounce) clearTimeout(this.refreshDebounce);
  }

  goBack(): void {
    void this.router.navigate(['/dashboard/analytics']);
  }

  openPortfolioPage(path: string): void {
    const url = path.startsWith('/') ? path : `/${path}`;
    window.open(url, '_blank', 'noopener');
  }

  formatMs(ms: number): string {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return formatDuration(Math.round(ms / 1000));
  }

  interestTypeIcon(type: string): string {
    switch (type) {
      case 'project':
        return 'folder';
      case 'skill':
        return 'psychology';
      case 'experience':
        return 'work';
      case 'education':
        return 'school';
      case 'cta':
        return 'ads_click';
      default:
        return 'touch_app';
    }
  }

  isSessionActive(session: VisitorSessionDetail): boolean {
    if (!session.last_seen_at) return false;
    return Date.now() - new Date(session.last_seen_at).getTime() < ACTIVE_VISITOR_THRESHOLD_MS;
  }

  startReplay(): void {
    const pages = this.journeyPages();
    if (pages.length === 0) return;
    this.stopReplay();
    this.replaying.set(true);
    this.replayIndex.set(0);
    this.scheduleNextReplayStep();
  }

  stopReplay(): void {
    this.replaying.set(false);
    if (this.replayTimer) {
      clearTimeout(this.replayTimer);
      this.replayTimer = null;
    }
  }

  /**
   * Hold the current page highlighted for its own (clamped) dwell time, then
   * advance. The final page gets a full turn before `replaying` clears — the
   * template only highlights while `replaying()` is true, so ending the replay
   * in the same tick that reaches the last index would skip rendering it.
   */
  private scheduleNextReplayStep(): void {
    const pages = this.journeyPages();
    const index = this.replayIndex();
    if (!this.replaying() || index < 0 || index >= pages.length) {
      this.replaying.set(false);
      return;
    }

    const current = pages[index];
    const durationMs = Math.min(
      JOURNEY_REPLAY_STEP_CAP_MS,
      Math.max(JOURNEY_REPLAY_STEP_MIN_MS, (current.duration_seconds || 1) * 200),
    );

    this.replayTimer = setTimeout(() => {
      this.replayTimer = null;
      if (!this.replaying()) return;

      // Last page has had its turn — finish without moving past the end.
      if (index >= pages.length - 1) {
        this.replaying.set(false);
        return;
      }

      this.replayIndex.update((i) => i + 1);
      this.scheduleNextReplayStep();
    }, durationMs);
  }

  private async loadDetail(hash: string): Promise<void> {
    this.loading.set(true);
    this.teardownLive();
    const data = await this.analytics.getVisitorDetail(hash);
    if (!data) {
      this.notFound.set(true);
      this.detail.set(null);
      this.loading.set(false);
      return;
    }
    this.notFound.set(false);
    this.detail.set(data);
    this.loading.set(false);

    if (data.is_active && data.active_session_id) {
      this.setupLive(data.active_session_id, hash);
    }
  }

  private setupLive(sessionId: string, visitorHash: string): void {
    this.liveChannel = this.analytics.subscribeToVisitorSession(sessionId, {
      onPageView: () => this.debouncedRefresh(visitorHash),
      onElementEngagement: () => this.debouncedRefresh(visitorHash),
      onSessionUpdate: () => this.debouncedRefresh(visitorHash),
    });
  }

  private debouncedRefresh(visitorHash: string): void {
    if (this.refreshDebounce) clearTimeout(this.refreshDebounce);
    this.refreshDebounce = setTimeout(async () => {
      const data = await this.analytics.getVisitorDetail(visitorHash);
      if (data) {
        this.detail.set(data);
        if (!data.is_active) {
          this.teardownLive();
        }
      }
    }, 400);
  }

  private teardownLive(): void {
    if (this.liveChannel) {
      this.liveChannel.unsubscribe();
      this.liveChannel = null;
    }
  }
}
