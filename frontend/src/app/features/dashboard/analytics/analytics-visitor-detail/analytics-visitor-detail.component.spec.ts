import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnalyticsVisitorDetailComponent } from './analytics-visitor-detail.component';
import { AnalyticsDashboardService } from '@core/services/analytics-dashboard.service';
import { VisitorDetail } from '@core/models/entities/analytics.model';
import {
  JOURNEY_REPLAY_STEP_CAP_MS,
  JOURNEY_REPLAY_STEP_MIN_MS,
} from '@shared/config/analytics.config';

/**
 * Build a VisitorDetail whose journey spans `paths.length` page views,
 * split across one session so journeyPages() preserves the given order.
 */
function detailWithJourney(paths: string[]): VisitorDetail {
  return {
    visitor_hash: 'testhash',
    session_history: [
      {
        id: 'session-1',
        started_at: '2026-07-24T10:00:00.000Z',
        last_seen_at: '2026-07-24T10:05:00.000Z',
        pages: paths.map((page_path, i) => ({
          page_path,
          page_title: page_path,
          created_at: new Date(Date.UTC(2026, 6, 24, 10, i)).toISOString(),
          duration_seconds: 1,
        })),
      },
    ],
    interests: [],
    is_active: false,
    active_session_id: null,
  } as unknown as VisitorDetail;
}

describe('AnalyticsVisitorDetailComponent — journey replay', () => {
  let component: AnalyticsVisitorDetailComponent;

  beforeEach(() => {
    vi.useFakeTimers();

    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: AnalyticsDashboardService,
          useValue: {
            getVisitorDetail: vi.fn().mockResolvedValue(null),
            subscribeToVisitorSession: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
          },
        },
      ],
    });

    component = TestBed.runInInjectionContext(() => new AnalyticsVisitorDetailComponent());
  });

  afterEach(() => {
    component.ngOnDestroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /**
   * Exact duration of one replay step for the 1-second pages built above,
   * mirroring the component's own clamp so timers advance a single step at a time.
   */
  const step = Math.min(JOURNEY_REPLAY_STEP_CAP_MS, Math.max(JOURNEY_REPLAY_STEP_MIN_MS, 200));

  it('keeps a single-page journey highlighted while replaying', () => {
    component.detail.set(detailWithJourney(['/']));

    component.startReplay();

    // The only page must be the highlighted step, not skipped past instantly.
    expect(component.replaying()).toBe(true);
    expect(component.replayIndex()).toBe(0);
  });

  it('highlights the final page of a two-page journey', () => {
    component.detail.set(detailWithJourney(['/', '/projects']));

    component.startReplay();
    expect(component.replayIndex()).toBe(0);

    vi.advanceTimersByTime(step);

    // Reaching the last page must still count as replaying, otherwise the
    // template condition (replaying() && replayIndex() === i) never renders it.
    expect(component.replayIndex()).toBe(1);
    expect(component.replaying()).toBe(true);
  });

  it('walks through every page of a multi-page journey and then stops', () => {
    const paths = ['/', '/projects', '/experience', '/skills', '/contact'];
    component.detail.set(detailWithJourney(paths));

    component.startReplay();

    const seen: number[] = [component.replayIndex()];
    for (let i = 0; i < paths.length - 1; i++) {
      vi.advanceTimersByTime(step);
      seen.push(component.replayIndex());
    }

    expect(seen).toEqual([0, 1, 2, 3, 4]);
    expect(component.replaying()).toBe(true);

    // Only after the last page has had its turn does the replay finish.
    vi.advanceTimersByTime(step);
    expect(component.replaying()).toBe(false);
  });

  it('stops cleanly when stopReplay is called mid-journey', () => {
    component.detail.set(detailWithJourney(['/', '/projects', '/skills']));

    component.startReplay();
    component.stopReplay();

    expect(component.replaying()).toBe(false);

    vi.advanceTimersByTime(step * 3);
    expect(component.replayIndex()).toBe(0);
  });
});
