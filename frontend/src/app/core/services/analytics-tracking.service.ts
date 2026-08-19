import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SupabaseClientService } from './supabase-client.service';
import { environment } from '../../../environments/environment';
import { ElementEngagementDelta } from '../models/entities/analytics.model';
import {
  INTEREST_FLUSH_INTERVAL_MS,
  SESSION_INACTIVITY_TIMEOUT_MS,
  TAB_REGISTRY_STALE_MS,
} from '@shared/config/analytics.config';

/** Recruiter-indicative referrer domains or sources */
const RECRUITER_REFERRERS = [
  'linkedin.com',
  'indeed.com',
  'glassdoor.com',
  'hired.com',
  'angel.co',
  'wellfound.com',
  'talent.com',
  'ziprecruiter.com',
  'monster.com',
  'computrabajo.com',
  'cletonboard',
  'infojobs.net',
  'manpower.com',
  'hays.com',
  'randstad.com',
  'adecco.com',
  'michaelpage.com',
  'roberthalf.com',
  'cv',
  'resume',
  'curriculum',
];

/** Pages that recruiters typically visit (multiple = likely recruiter) */
const RECRUITER_INTEREST_PAGES = [
  '/experience',
  '/projects',
  '/skills',
  '/education',
  '/contact',
  '/competitions',
];

/**
 * Map of known redirect/tracker domains to their actual source platform.
 * Platforms like LinkedIn wrap outbound links through tracker domains
 * (e.g., lnkd.in, l.linkedin.com) which strips the original referrer.
 */
const REFERRER_DOMAIN_MAP: Record<string, string> = {
  // LinkedIn
  'lnkd.in': 'linkedin.com',
  'l.linkedin.com': 'linkedin.com',
  'linkedin.com': 'linkedin.com',
  // Twitter/X
  't.co': 'x.com',
  'x.com': 'x.com',
  'twitter.com': 'x.com',
  // Facebook / Meta
  'l.facebook.com': 'facebook.com',
  'lm.facebook.com': 'facebook.com',
  'facebook.com': 'facebook.com',
  'l.instagram.com': 'instagram.com',
  'instagram.com': 'instagram.com',
  // Google
  'google.com': 'google.com',
  'google.co': 'google.com',
  // Indeed
  'indeed.com': 'indeed.com',
  // GitHub
  'github.com': 'github.com',
  // Glassdoor
  'glassdoor.com': 'glassdoor.com',
};

/**
 * User-agent substrings that identify bots, crawlers and link-preview fetchers.
 * These generate phantom "sessions" (a single sub-second page view with no
 * interaction) that pollute visitor metrics, so they are excluded from tracking.
 */
const BOT_UA_PATTERN =
  /bot|crawler|spider|crawling|facebookexternalhit|bingbot|googlebot|slurp|duckduckbot|baiduspider|yandex|sogou|exabot|ia_archiver|semrush|ahrefs|mj12bot|dotbot|petalbot|applebot|headlesschrome|phantomjs|puppeteer|playwright|lighthouse|chrome-lighthouse|whatsapp|telegrambot|twitterbot|discordbot|embedly|preview/i;

/**
 * Infrastructure providers commonly used by crawlers that impersonate regular
 * browsers. These bots cannot be identified reliably from their user agent.
 */
const DATACENTER_ORG_PATTERN =
  /microsoft|azure|amazon|aws|google cloud|gcp|digitalocean|hetzner|ovh|linode|vultr|cloudflare|alibaba|tencent|oracle|scaleway|leaseweb|m247|datacamp|hosting|colocation/i;

/** How long (ms) a visitor's geolocation stays cached before re-fetching (7 days) */
const GEO_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Duration heartbeat interval in milliseconds (30 seconds) */
const DURATION_HEARTBEAT_MS = 30_000;

/** First heartbeat delay — save duration quickly in case user leaves early (5 seconds) */
const FIRST_HEARTBEAT_MS = 5_000;

/** Idle timeout in milliseconds (5 minutes).
 *  After this period without user interaction (mouse, keyboard, scroll, touch),
 *  duration tracking pauses to prevent inflated times from idle tabs. */
const IDLE_TIMEOUT_MS = 5 * 60 * 1000;

/** Maximum number of retry attempts for transient Supabase errors (520, network failures) */
const MAX_RETRIES = 3;

/** Base delay in ms for exponential backoff (doubles each attempt: 500, 1000, 2000) */
const RETRY_BASE_DELAY_MS = 500;

interface SessionAttribution {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
}

/** User interaction events that reset the idle timer */
const ACTIVITY_EVENTS: (keyof DocumentEventMap)[] = [
  'mousemove',
  'mousedown',
  'keydown',
  'scroll',
  'touchstart',
  'pointerdown',
];

/**
 * Analytics tracking service for portfolio visitors.
 *
 * Responsibilities:
 * - Track page views from anonymous visitors (portfolio)
 * - Detect potential recruiter sessions based on referrer and browsing patterns
 * - Manage session lifecycle (init, heartbeat, idle detection, finalize)
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsTrackingService {
  private client = inject(SupabaseClientService);
  private platformId = inject(PLATFORM_ID);

  private sessionId: string | null = null;
  private pagesVisitedInSession: string[] = [];
  private capturedRef: string | null = null;
  private resolvedReferrerSource: string | null = null;
  private resolvedAttribution: SessionAttribution = {
    source: null,
    medium: null,
    campaign: null,
    content: null,
  };
  private currentPageStartTime: number = 0;
  private currentPagePath: string | null = null;
  private currentPageViewId: number | null = null;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private heartbeatTimeout: ReturnType<typeof setTimeout> | null = null;
  private lastHeartbeatDuration: number = 0;

  /** Idle detection state */
  private idleTimeout: ReturnType<typeof setTimeout> | null = null;
  private isIdle = false;
  private idleSince: number = 0;
  private accumulatedIdleMs: number = 0;
  private activityListenersBound = false;
  private boundOnActivity = this.onUserActivity.bind(this);

  /** Flag to prevent concurrent session recovery loops */
  private isRecoveringSession = false;

  /** True when the current user-agent is a bot/crawler — tracking is skipped entirely */
  private isBot = false;

  /** True when this browser belongs to the site owner — tracking is skipped entirely */
  private isOwner = false;

  /**
   * Identifies this tab within the shared open-tab registry. Sessions span every
   * tab of the browser, so presence may only end when the last tab deregisters.
   */
  private readonly tabId = Math.random().toString(36).slice(2) + Date.now().toString(36);

  /** Batched element engagement deltas awaiting flush */
  private engagementQueue = new Map<string, ElementEngagementDelta>();
  private engagementFlushInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Capture referrer source immediately before Angular router strips them
    // Priority: /from/:source path > ?ref= query param > ?utm_source= > previously stored
    if (isPlatformBrowser(this.platformId)) {
      this.isBot = BOT_UA_PATTERN.test(navigator.userAgent || '');
      try {
        // 1. Check /from/:source path (most reliable — platforms can't strip paths)
        const pathMatch = window.location.pathname.match(/^\/from\/([^/]+)/);
        if (pathMatch) {
          const sourceMap: Record<string, string> = {
            linkedin: 'linkedin.com',
            github: 'github.com',
            indeed: 'indeed.com',
            glassdoor: 'glassdoor.com',
            twitter: 'x.com',
            x: 'x.com',
            instagram: 'instagram.com',
            facebook: 'facebook.com',
            cv: 'cv',
            resume: 'resume',
            curriculum: 'curriculum',
          };
          const raw = decodeURIComponent(pathMatch[1]).toLowerCase();
          this.capturedRef = sourceMap[raw] || pathMatch[1];
          sessionStorage.setItem('analytics_ref', this.capturedRef);
        } else {
          // 2. Check ?ref= / ?utm_source= query params
          const params = new URLSearchParams(window.location.search);
          const ref = params.get('ref') || params.get('utm_source');
          if (ref) {
            this.capturedRef = ref;
            sessionStorage.setItem('analytics_ref', ref);
          } else {
            // 3. Check if we stored it from a previous redirect
            this.capturedRef = sessionStorage.getItem('analytics_ref');
          }
        }
      } catch {
        // Ignore
      }
    }
  }

  // ==================== TRACKING (Public Portfolio) ====================

  /**
   * Initialize a visitor session. Called once when the portfolio layout loads.
   * Creates or resumes a session based on a visitor fingerprint hash.
   * Includes retry with exponential backoff for transient Supabase errors.
   */
  async initSession(referrer?: string): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || this.isBot) return;

    // The site owner browsing their own portfolio is not a visitor.
    if (await this.isOwnerTraffic()) {
      this.isOwner = true;
      return;
    }

    const visitorHash = this.generateVisitorHash();

    // Priority: direct ref param (from ActivatedRoute) > cookie (set by inline script, survives 302) > URL params > document.referrer
    const refFromCookie = this.getCookie('analytics_ref');
    const attribution = this.resolveAttribution(referrer, refFromCookie);
    const rawReferrer = attribution.source || document.referrer;
    const referrerSource = attribution.source || this.extractReferrerSource(rawReferrer);
    this.resolvedAttribution = { ...attribution, source: referrerSource };
    this.resolvedReferrerSource = referrerSource;
    const deviceInfo = this.getDeviceInfo();
    const geo = await this.fetchGeolocation(visitorHash);

    if (geo?.organization && DATACENTER_ORG_PATTERN.test(geo.organization)) {
      this.isBot = true;
      return;
    }

    await this.withRetry(async () => {
      const existingSessionId = this.getStoredSessionId();

      if (existingSessionId) {
        // Touch the existing session: bump last_seen_at + page-view count and,
        // when we resolved a referrer, refresh the recruiter flag. Writes go
        // through the SECURITY DEFINER RPC because anon has no direct UPDATE.
        const { error } = await this.client.client.rpc('touch_session', {
          p_session_id: existingSessionId,
          p_page_views: this.getStoredPageCount() + 1,
          p_is_recruiter: referrerSource ? this.isRecruiterReferrer(referrerSource) : null,
        });

        if (!error) {
          this.sessionId = existingSessionId;
          return;
        }
        // If the stored session no longer exists (FK error / 404), clear it and create a new one
        this.clearStoredSession();
      }

      // Create a new session — generate ID client-side to avoid needing SELECT after INSERT
      await this.createNewSession(
        visitorHash,
        referrerSource,
        deviceInfo,
        geo,
        this.resolvedAttribution,
      );
    }, 'initSession');
  }

  /**
   * Create a brand-new visitor session row and store it locally.
   */
  private async createNewSession(
    visitorHash: string,
    referrerSource: string | null,
    deviceInfo: { deviceType: string; browser: string; os: string },
    geo: { country: string | null; city: string | null; organization: string | null } | null,
    attribution: SessionAttribution = this.resolvedAttribution,
  ): Promise<void> {
    const isRecruiter = this.isRecruiterReferrer(referrerSource);
    const sessionId = crypto.randomUUID();

    const { error } = await this.client.client.from('visitor_session').insert({
      id: sessionId,
      visitor_hash: visitorHash,
      referrer_source: referrerSource,
      is_potential_recruiter: isRecruiter,
      user_agent: navigator.userAgent,
      device_type: deviceInfo.deviceType,
      browser: deviceInfo.browser,
      os: deviceInfo.os,
      country: geo?.country || null,
      city: geo?.city || null,
      organization: geo?.organization || null,
      browser_language: navigator.language || null,
      utm_source: attribution.source,
      utm_medium: attribution.medium,
      utm_campaign: attribution.campaign,
      utm_content: attribution.content,
      landing_path: window.location.pathname || '/',
    });

    if (error) throw error; // Let retry handle it

    this.sessionId = sessionId;
    this.storeSessionId(sessionId);
    // Start at 0: the first trackPageView then sets it to 1, matching the single
    // page_view row (avoids the old off-by-one where the counter was views + 1).
    this.storePageCount(0);
    // Clear captured ref so it doesn't persist to future sessions
    try {
      sessionStorage.removeItem('analytics_ref');
      document.cookie = 'analytics_ref=;path=/;max-age=0';
      document.cookie = 'analytics_attribution=;path=/;max-age=0';
    } catch {
      /* sessionStorage may be unavailable */
    }
  }

  /**
   * Track a page view. Called on each route navigation.
   * Includes retry and automatic session recovery if the FK constraint fails.
   */
  async trackPageView(pagePath: string, pageTitle?: string): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || this.isBot || !this.sessionId) return;

    // Update duration of previous page before tracking new one
    await this.updateCurrentPageDuration();
    this.stopHeartbeat();

    // Strip query params and fragments from page path
    const cleanPath = pagePath.split('?')[0].split('#')[0] || '/';
    this.pagesVisitedInSession.push(cleanPath);

    await this.withRetry(async () => {
      const { data: insertedId, error } = await this.client.client.rpc('insert_page_view', {
        p_session_id: this.sessionId,
        p_page_path: cleanPath,
        p_page_title: pageTitle || null,
        p_referrer: document.referrer || null,
      });

      // FK violation (409/23503) = session no longer exists → recover
      if (error && this.isForeignKeyError(error)) {
        await this.recoverSession();
        // Retry the insert with the new session
        const { data: retryId } = await this.client.client.rpc('insert_page_view', {
          p_session_id: this.sessionId,
          p_page_path: cleanPath,
          p_page_title: pageTitle || null,
          p_referrer: document.referrer || null,
        });
        this.applyPageViewState(cleanPath, (retryId as number) ?? null);
        return;
      }

      if (error) throw error; // Let retry handle transient errors

      this.applyPageViewState(cleanPath, (insertedId as number) ?? null);

      // Update page count and check recruiter pattern
      const count = this.getStoredPageCount() + 1;
      this.storePageCount(count);

      await this.client.client.rpc('touch_session', {
        p_session_id: this.sessionId,
        p_page_views: count,
        p_is_recruiter: this.detectRecruiterPattern(),
      });
    }, 'trackPageView');
  }

  /**
   * Apply shared page-view state after a successful insert.
   */
  private applyPageViewState(cleanPath: string, pageViewId: number | null): void {
    this.currentPagePath = cleanPath;
    this.currentPageStartTime = Date.now();
    this.lastHeartbeatDuration = 0;
    this.currentPageViewId = pageViewId;
    this.accumulatedIdleMs = 0;
    this.isIdle = false;
    this.idleSince = 0;
    this.startHeartbeat();
  }

  /**
   * Update the duration of the current page view.
   * Called when navigating away from a page or leaving the site.
   * Includes retry with exponential backoff for transient errors.
   *
   * insert_page_view() always returns the row id, so currentPageViewId is known
   * and we can update by id through the SECURITY DEFINER RPC (session id doubles
   * as the authorization token).
   */
  async updateCurrentPageDuration(): Promise<void> {
    if (!this.sessionId || !this.currentPageViewId || !this.currentPageStartTime) return;

    const durationSeconds = this.getActiveDurationSeconds();
    if (durationSeconds <= 0) return;

    await this.withRetry(async () => {
      const { error } = await this.client.client.rpc('update_page_view_duration', {
        p_page_view_id: this.currentPageViewId,
        p_session_id: this.sessionId,
        p_duration: durationSeconds,
      });
      if (error) throw error;
    }, 'updateCurrentPageDuration');
  }

  /**
   * Finalize duration tracking when user leaves. Called from component OnDestroy.
   * Updates both the page view duration and the session's last_seen_at (exit time).
   */
  finalizeSession(): void {
    this.stopHeartbeat();
    this.stopIdleDetection();

    if (!this.sessionId || !this.currentPageViewId || !this.currentPageStartTime) return;

    const durationSeconds = this.getActiveDurationSeconds();
    if (durationSeconds <= 0) return;

    this.sendKeepaliveUpdates(durationSeconds);
  }

  /**
   * Setup visibility change and pagehide listeners for more reliable
   * duration tracking, especially on mobile where beforeunload is unreliable.
   * Called once from the portfolio layout component.
   */
  setupPageLifecycleListeners(): void {
    if (!isPlatformBrowser(this.platformId) || this.isBot || this.isOwner) return;

    // Join the shared registry so this tab counts towards keeping the session live.
    this.registerTab();

    // visibilitychange fires when user switches tabs, minimizes browser, etc.
    // More reliable than beforeunload on mobile.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        // Treat a hidden tab as idle: flush what we have, then stop counting
        // so background time is not added to the page duration.
        this.enterIdle();
        this.flushElementEngagementsKeepalive();
      } else if (document.visibilityState === 'visible') {
        // Resume: discount the hidden period, restart heartbeat, reset the timer.
        // Re-register in case this tab was pruned as stale while backgrounded;
        // the touch that follows clears any ended_at marker server-side.
        this.refreshTabRegistration();
        this.resumeFromIdle();
        this.resetIdleTimer();
      }
    });

    // pagehide is the last reliable event before a page is discarded (iOS Safari)
    window.addEventListener('pagehide', () => {
      // Only the visitor's LAST tab ends the session. While another tab remains,
      // touching keeps the session live; ending it would wrongly clear presence.
      const isLastTab = this.unregisterTab() === 0;

      this.flushCurrentDuration({ touchSession: !isLastTab });
      this.flushElementEngagementsKeepalive();

      if (isLastTab) this.endSessionKeepalive();
    });

    // Start idle detection
    this.startIdleDetection();
  }

  /**
   * Track a CV download event. Called when a visitor clicks the download button.
   * Captures which document was downloaded, its language, and the session context.
   */
  async trackCvDownload(params: {
    documentId?: number;
    fileName?: string;
    language?: string;
  }): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || this.isBot || this.isOwner) return;

    try {
      await this.client.client.from('cv_download').insert({
        session_id: this.sessionId || null,
        document_id: params.documentId || null,
        file_name: params.fileName || null,
        language: params.language || null,
      });
    } catch {
      // Silently fail — analytics should never break the portfolio
    }
  }

  /**
   * Queue an element interest delta (hover / visible / click). Flushed in batches.
   */
  trackElementEngagement(delta: ElementEngagementDelta): void {
    if (!isPlatformBrowser(this.platformId) || this.isBot || !this.sessionId) return;

    const pagePath = this.normalizePagePath(delta.pagePath || this.currentPagePath || '/');
    const key = `${pagePath}|${delta.elementType}|${delta.elementKey}`;
    const existing = this.engagementQueue.get(key);

    if (existing) {
      existing.hoverMs += delta.hoverMs;
      existing.visibleMs += delta.visibleMs;
      existing.clickCount += delta.clickCount;
      if (delta.elementLabel) existing.elementLabel = delta.elementLabel;
    } else {
      this.engagementQueue.set(key, {
        pagePath,
        elementType: delta.elementType,
        elementKey: delta.elementKey,
        elementLabel: delta.elementLabel ?? null,
        hoverMs: delta.hoverMs,
        visibleMs: delta.visibleMs,
        clickCount: delta.clickCount,
      });
    }

    this.ensureEngagementFlushLoop();
  }

  /** Force-flush queued engagements (page hide / destroy). */
  flushElementEngagements(): void {
    void this.flushEngagementQueue();
  }

  private normalizePagePath(pagePath: string): string {
    return pagePath.split('?')[0].split('#')[0] || '/';
  }

  private ensureEngagementFlushLoop(): void {
    if (this.engagementFlushInterval) return;
    this.engagementFlushInterval = setInterval(() => {
      void this.flushEngagementQueue();
    }, INTEREST_FLUSH_INTERVAL_MS);
  }

  private async flushEngagementQueue(): Promise<void> {
    if (!this.sessionId || this.engagementQueue.size === 0) {
      if (this.engagementQueue.size === 0 && this.engagementFlushInterval) {
        clearInterval(this.engagementFlushInterval);
        this.engagementFlushInterval = null;
      }
      return;
    }

    const batch = Array.from(this.engagementQueue.values());
    this.engagementQueue.clear();

    await Promise.all(
      batch.map(async (delta) => {
        try {
          await this.client.client.rpc('upsert_element_engagement', {
            p_session_id: this.sessionId,
            p_page_path: delta.pagePath,
            p_element_type: delta.elementType,
            p_element_key: delta.elementKey,
            p_element_label: delta.elementLabel ?? null,
            p_hover_ms: Math.round(delta.hoverMs),
            p_visible_ms: Math.round(delta.visibleMs),
            p_click_count: delta.clickCount,
          });
        } catch {
          // Re-queue failed deltas so the next flush can retry
          this.trackElementEngagement(delta);
        }
      }),
    );
  }

  private flushElementEngagementsKeepalive(): void {
    if (!this.sessionId || this.engagementQueue.size === 0) return;
    const batch = Array.from(this.engagementQueue.values());
    this.engagementQueue.clear();
    this.flushEngagementsViaKeepalive(batch);
  }

  private flushEngagementsViaKeepalive(batch: ElementEngagementDelta[]): void {
    if (!this.sessionId || batch.length === 0) return;

    const headers = {
      'Content-Type': 'application/json',
      apikey: environment.supabaseKey,
      Authorization: `Bearer ${environment.supabaseKey}`,
    };

    for (const delta of batch) {
      try {
        fetch(`${environment.supabaseUrl}/rest/v1/rpc/upsert_element_engagement`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            p_session_id: this.sessionId,
            p_page_path: delta.pagePath,
            p_element_type: delta.elementType,
            p_element_key: delta.elementKey,
            p_element_label: delta.elementLabel ?? null,
            p_hover_ms: Math.round(delta.hoverMs),
            p_visible_ms: Math.round(delta.visibleMs),
            p_click_count: delta.clickCount,
          }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Silently fail
      }
    }
  }

  // ==================== PRIVATE HELPERS ====================

  /**
   * Flush the current page duration to the DB using fetch+keepalive.
   * Called from visibility/lifecycle events — must be fast and non-blocking.
   * Also updates session last_seen_at to track exit time.
   */
  private flushCurrentDuration(options?: { touchSession?: boolean }): void {
    this.stopHeartbeat();

    if (!this.sessionId || !this.currentPageViewId || !this.currentPageStartTime) return;

    const durationSeconds = this.getActiveDurationSeconds();
    if (durationSeconds <= 0 || durationSeconds === this.lastHeartbeatDuration) return;

    this.sendKeepaliveUpdates(durationSeconds, options);
    this.lastHeartbeatDuration = durationSeconds;
  }

  /**
   * Send the page-view duration and a session touch through the tracking RPCs
   * using fetch+keepalive, so the writes survive page unload / tab hide.
   * Posts to the PostgREST /rpc endpoints (the SECURITY DEFINER functions) —
   * anon has no direct UPDATE on these tables.
   */
  private sendKeepaliveUpdates(
    durationSeconds: number,
    options?: { touchSession?: boolean },
  ): void {
    const headers = {
      'Content-Type': 'application/json',
      apikey: environment.supabaseKey,
      Authorization: `Bearer ${environment.supabaseKey}`,
    };

    try {
      // 1. Update the current page view's duration
      fetch(`${environment.supabaseUrl}/rest/v1/rpc/update_page_view_duration`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          p_page_view_id: this.currentPageViewId,
          p_session_id: this.sessionId,
          p_duration: durationSeconds,
        }),
        keepalive: true,
      }).catch(() => {});

      // 2. Touch the session (updates last_seen_at = exit timestamp).
      // Skipped when the last tab is closing: touch_session clears ended_at, so
      // racing it against end_session could resurrect the session as "active".
      if (options?.touchSession !== false) {
        fetch(`${environment.supabaseUrl}/rest/v1/rpc/touch_session`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ p_session_id: this.sessionId }),
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Silently fail
    }
  }

  // ==================== HEARTBEAT ====================

  /**
   * Start duration heartbeat: fires once quickly (5s) to capture short visits,
   * then switches to a 30s periodic interval for long-lived pages.
   */
  private startHeartbeat(): void {
    this.stopHeartbeat();

    if (!this.currentPageViewId || !this.currentPageStartTime) return;

    // First rapid tick — captures users who leave within the first 30 seconds
    this.heartbeatTimeout = setTimeout(() => {
      this.heartbeatTick();

      // Then switch to steady 30s interval
      this.heartbeatInterval = setInterval(() => {
        this.heartbeatTick();
      }, DURATION_HEARTBEAT_MS);
    }, FIRST_HEARTBEAT_MS);
  }

  /**
   * Single heartbeat tick — updates the current page view's duration in the DB.
   * Skips update when user is idle (no interaction for 5 minutes).
   * Uses a single retry attempt (non-blocking) to handle transient errors.
   */
  private async heartbeatTick(): Promise<void> {
    if (!this.currentPageViewId || !this.currentPageStartTime) {
      this.stopHeartbeat();
      return;
    }

    // Only update if page is visible and user is NOT idle
    if (document.visibilityState !== 'visible') return;
    if (this.isIdle) return;

    // Prove this tab is still alive so the registry doesn't prune it as stale.
    this.refreshTabRegistration();

    const durationSeconds = this.getActiveDurationSeconds();
    if (durationSeconds <= 0 || durationSeconds === this.lastHeartbeatDuration) return;

    await this.withRetry(
      async () => {
        const { error } = await this.client.client.rpc('update_page_view_duration', {
          p_page_view_id: this.currentPageViewId,
          p_session_id: this.sessionId,
          p_duration: durationSeconds,
        });
        if (error) throw error;
        this.lastHeartbeatDuration = durationSeconds;

        // Also touch the session (updates last_seen_at)
        await this.client.client.rpc('touch_session', { p_session_id: this.sessionId });
      },
      'heartbeatTick',
      1,
    ); // Only 1 retry for heartbeat — next tick will cover it
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // ==================== IDLE DETECTION ====================

  /**
   * Calculates the active (non-idle) duration in seconds for the current page view.
   * Subtracts accumulated idle time from the total elapsed time.
   */
  private getActiveDurationSeconds(): number {
    if (!this.currentPageStartTime) return 0;
    const elapsed = Date.now() - this.currentPageStartTime;
    const currentIdleMs = this.isIdle ? Date.now() - this.idleSince : 0;
    const activeMs = elapsed - this.accumulatedIdleMs - currentIdleMs;
    // Cap at 1 hour client-side (mirrors the server clamp in the tracking RPCs).
    return Math.min(Math.max(0, Math.round(activeMs / 1000)), 3600);
  }

  /**
   * Start idle detection: listen for user interaction events and
   * pause duration tracking when user is inactive for IDLE_TIMEOUT_MS.
   */
  private startIdleDetection(): void {
    if (!isPlatformBrowser(this.platformId) || this.activityListenersBound) return;

    for (const event of ACTIVITY_EVENTS) {
      document.addEventListener(event, this.boundOnActivity, { passive: true });
    }
    this.activityListenersBound = true;
    this.resetIdleTimer();
  }

  /**
   * Stop idle detection and clean up event listeners.
   */
  private stopIdleDetection(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    for (const event of ACTIVITY_EVENTS) {
      document.removeEventListener(event, this.boundOnActivity);
    }
    this.activityListenersBound = false;

    if (this.idleTimeout) {
      clearTimeout(this.idleTimeout);
      this.idleTimeout = null;
    }
  }

  /**
   * Called on every user interaction. Resets the idle timer.
   * If the user was idle, resumes tracking.
   */
  private onUserActivity(): void {
    this.resumeFromIdle();
    this.resetIdleTimer();
  }

  /**
   * Enter the idle state: flush the current duration, then stop counting time.
   * Triggered by the idle timeout or by the tab becoming hidden.
   */
  private enterIdle(): void {
    if (this.isIdle) return;
    this.isIdle = true;
    this.idleSince = Date.now();
    // Flush current duration before going idle (also stops the heartbeat).
    this.flushCurrentDuration();
  }

  /**
   * Leave the idle state: accumulate the idle period so it is excluded from the
   * page duration, then resume the heartbeat. No-op if not currently idle.
   */
  private resumeFromIdle(): void {
    if (!this.isIdle) return;
    this.accumulatedIdleMs += Date.now() - this.idleSince;
    this.isIdle = false;
    this.idleSince = 0;
    this.startHeartbeat();
  }

  /**
   * Reset the idle timer. After IDLE_TIMEOUT_MS of no activity, mark as idle.
   */
  private resetIdleTimer(): void {
    if (this.idleTimeout) {
      clearTimeout(this.idleTimeout);
    }
    this.idleTimeout = setTimeout(() => this.enterIdle(), IDLE_TIMEOUT_MS);
  }

  // ==================== PRIVATE HELPERS (continued) ====================

  /**
   * Whether this browser belongs to the site owner, whose own visits should not
   * appear in the analytics.
   *
   * Detected from the presence of a Supabase auth session: only the owner can
   * sign in, and the dashboard shares an origin (and therefore localStorage)
   * with the public portfolio, so a portfolio tab can tell that the admin panel
   * is signed in — the exact "same browser, second tab" case that used to be
   * recorded as a stranger.
   *
   * The result is latched into localStorage so the exclusion also holds after
   * signing out, when the auth session is gone but it is still the owner's
   * browser. Visiting with `?tracking=on` clears the latch, so the owner can
   * still verify that tracking works.
   */
  private async isOwnerTraffic(): Promise<boolean> {
    if (this.getQueryParam('tracking') === 'on') {
      try {
        localStorage.removeItem('analytics_exclude_owner');
      } catch {
        // Ignore
      }
      return false;
    }

    try {
      if (localStorage.getItem('analytics_exclude_owner') === '1') return true;
    } catch {
      // localStorage may be unavailable — fall through to the auth check
    }

    try {
      const { data } = await this.client.client.auth.getSession();
      if (!data?.session) return false;
    } catch {
      // No auth client available (or it threw) — treat as a normal visitor
      return false;
    }

    try {
      localStorage.setItem('analytics_exclude_owner', '1');
    } catch {
      // Ignore
    }
    return true;
  }

  /**
   * Generate a simple visitor hash based on available browser information.
   * This is privacy-friendly — no cookies needed, just a fingerprint.
   */
  private generateVisitorHash(): string {
    const components = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      screen.colorDepth,
      new Date().getTimezoneOffset(),
    ];
    return this.simpleHash(components.join('|'));
  }

  /**
   * Simple string hash (djb2 algorithm).
   */
  private simpleHash(str: string): string {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 33) ^ str.charCodeAt(i);
    }
    return (hash >>> 0).toString(36);
  }

  /**
   * Extract the source domain from a referrer URL.
   * Maps known redirect/tracker domains (e.g., lnkd.in → linkedin.com).
   */
  private extractReferrerSource(referrer: string): string | null {
    if (!referrer) return null;
    try {
      const url = new URL(referrer);
      const hostname = url.hostname.replace(/^www\./, '');

      // Drop self-referrals: navigations within our own site are not a traffic
      // source and would otherwise show up as a top "referrer".
      if (this.isSelfReferral(hostname)) return null;

      // Check if this hostname (or any parent domain) is in our known map
      const mapped = this.mapReferrerDomain(hostname);
      return mapped || hostname;
    } catch {
      return null;
    }
  }

  /**
   * Check whether a referrer hostname belongs to our own site (self-referral).
   * Compares against the current origin's host, so it works for the Vercel
   * domain and any future custom domain without hardcoding.
   */
  private isSelfReferral(hostname: string): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    const ownHost = window.location.hostname.replace(/^www\./, '');
    return hostname === ownHost || hostname.endsWith('.' + ownHost);
  }

  /**
   * Map a hostname to its known source platform.
   * Checks the full hostname first, then progressively strips subdomains.
   * e.g., "l.linkedin.com" → "linkedin.com", "lnkd.in" → "linkedin.com"
   */
  private mapReferrerDomain(hostname: string): string | null {
    // Direct match
    if (REFERRER_DOMAIN_MAP[hostname]) {
      return REFERRER_DOMAIN_MAP[hostname];
    }
    // Check parent domains (e.g., "sub.example.com" → "example.com")
    const parts = hostname.split('.');
    for (let i = 1; i < parts.length - 1; i++) {
      const parent = parts.slice(i).join('.');
      if (REFERRER_DOMAIN_MAP[parent]) {
        return REFERRER_DOMAIN_MAP[parent];
      }
    }
    return null;
  }

  /**
   * Check if the referrer matches known recruiter platforms.
   */
  private isRecruiterReferrer(source: string | null): boolean {
    if (!source) return false;
    return RECRUITER_REFERRERS.some((r) => source.includes(r));
  }

  /**
   * Detect recruiter browsing patterns:
   * - Came from a recruiter platform, OR
   * - Visited 3+ different "interest" pages (experience, projects, skills, etc.)
   */
  private detectRecruiterPattern(): boolean {
    // Check captured ref from ?ref= query param or previously resolved source
    if (this.isRecruiterReferrer(this.capturedRef)) return true;
    if (this.isRecruiterReferrer(this.resolvedReferrerSource)) return true;

    const referrerSource = this.extractReferrerSource(document.referrer);
    if (this.isRecruiterReferrer(referrerSource)) return true;

    const interestPages = new Set(
      this.pagesVisitedInSession.filter((p) =>
        RECRUITER_INTEREST_PAGES.some((rp) => p.startsWith(rp)),
      ),
    );
    return interestPages.size >= 3;
  }

  /**
   * Get device information from the user agent.
   */
  private getDeviceInfo(): { deviceType: string; browser: string; os: string } {
    const ua = navigator.userAgent;

    // Device type
    let deviceType = 'desktop';
    if (/Mobi|Android/i.test(ua)) deviceType = 'mobile';
    else if (/Tablet|iPad/i.test(ua)) deviceType = 'tablet';

    // Browser
    let browser = 'unknown';
    if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Edg')) browser = 'Edge';
    else if (ua.includes('Chrome')) browser = 'Chrome';
    else if (ua.includes('Safari')) browser = 'Safari';
    else if (ua.includes('Opera') || ua.includes('OPR')) browser = 'Opera';

    // OS
    let os = 'unknown';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Mac OS')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

    return { deviceType, browser, os };
  }

  // ==================== SESSION STORAGE (shared across tabs) ====================
  //
  // Session state lives in localStorage, not sessionStorage: sessionStorage is
  // scoped to a single tab, so opening the portfolio in a second tab used to
  // create a whole extra visitor_session — the same person showed up twice in
  // the live visitor list and inflated the session count. localStorage is shared
  // across tabs of the same browser, so every tab joins the same session and
  // SESSION_INACTIVITY_TIMEOUT_MS (not tab lifetime) is what ends it.

  /**
   * Return the stored session id, or null when there is none or it has gone
   * stale (no activity for SESSION_INACTIVITY_TIMEOUT_MS). A stale session is
   * cleared so the caller creates a fresh one.
   */
  private getStoredSessionId(): string | null {
    try {
      const id = localStorage.getItem('analytics_session_id');
      if (!id) return null;

      const lastActivity = parseInt(localStorage.getItem('analytics_session_activity') || '0', 10);
      if (!lastActivity || Date.now() - lastActivity > SESSION_INACTIVITY_TIMEOUT_MS) {
        this.clearStoredSession();
        return null;
      }

      this.markSessionActivity();
      return id;
    } catch {
      return null;
    }
  }

  private storeSessionId(id: string): void {
    try {
      localStorage.setItem('analytics_session_id', id);
      this.markSessionActivity();
    } catch {
      // Ignore
    }
  }

  /** Refresh the session's activity stamp so the inactivity window slides. */
  private markSessionActivity(): void {
    try {
      localStorage.setItem('analytics_session_activity', Date.now().toString());
    } catch {
      // Ignore
    }
  }

  private getStoredPageCount(): number {
    try {
      return parseInt(localStorage.getItem('analytics_page_count') || '0', 10);
    } catch {
      return 0;
    }
  }

  private storePageCount(count: number): void {
    try {
      localStorage.setItem('analytics_page_count', count.toString());
      this.markSessionActivity();
    } catch {
      // Ignore
    }
  }

  // ==================== OPEN-TAB REGISTRY ====================
  //
  // Presence must drop when the visitor's LAST tab goes away — but a session is
  // shared across tabs, so one tab closing is not the end of the session. Each
  // tab registers itself in localStorage and deregisters on pagehide; only when
  // the registry empties does the session get marked ended.

  /** Add this tab to the shared registry, pruning any tabs that died silently. */
  private registerTab(): void {
    this.updateTabRegistry((tabs) => {
      tabs.set(this.tabId, Date.now());
    });
  }

  /** Keep this tab's entry fresh so it is not pruned as stale. */
  private refreshTabRegistration(): void {
    this.registerTab();
  }

  /**
   * Remove this tab from the registry.
   * @returns how many other tabs are still open.
   */
  private unregisterTab(): number {
    let remaining = 0;
    this.updateTabRegistry((tabs) => {
      tabs.delete(this.tabId);
      remaining = tabs.size;
    });
    return remaining;
  }

  /**
   * Read, prune, mutate and write back the tab registry.
   * Entries older than TAB_REGISTRY_STALE_MS are dropped — they belong to tabs
   * that were killed without firing `pagehide`.
   */
  private updateTabRegistry(mutate: (tabs: Map<string, number>) => void): void {
    try {
      const tabs = new Map<string, number>();
      const raw = localStorage.getItem('analytics_open_tabs');

      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        const cutoff = Date.now() - TAB_REGISTRY_STALE_MS;
        for (const [id, ts] of Object.entries(parsed)) {
          if (typeof ts === 'number' && ts >= cutoff) tabs.set(id, ts);
        }
      }

      mutate(tabs);
      localStorage.setItem('analytics_open_tabs', JSON.stringify(Object.fromEntries(tabs)));
    } catch {
      // localStorage may be unavailable (private mode / quota) — ignore
    }
  }

  /**
   * Mark the session as ended via fetch+keepalive, so presence clears as soon
   * as the visitor's last tab closes instead of waiting out the 5-minute
   * last_seen_at threshold.
   */
  private endSessionKeepalive(): void {
    if (!this.sessionId) return;

    try {
      fetch(`${environment.supabaseUrl}/rest/v1/rpc/end_session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: environment.supabaseKey,
          Authorization: `Bearer ${environment.supabaseKey}`,
        },
        body: JSON.stringify({ p_session_id: this.sessionId }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Silently fail — analytics should never break the portfolio
    }
  }

  /**
   * Read a query parameter from the current URL.
   * Used to support ?ref= and ?utm_source= for referrer tracking.
   */
  private getQueryParam(name: string): string | null {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get(name);
    } catch {
      return null;
    }
  }

  /**
   * Fetch approximate geolocation from a free IP API.
   * Results are cached per visitor in localStorage for GEO_CACHE_TTL_MS so a
   * returning visitor (same fingerprint) doesn't hit the rate-limited ipapi.co
   * endpoint on every session. Fails silently — returns null if unreachable.
   */
  private async fetchGeolocation(visitorHash: string): Promise<{
    country: string | null;
    city: string | null;
    organization: string | null;
  } | null> {
    const cacheKey = `analytics_geo_${visitorHash}`;

    const cached = this.readCachedGeolocation(cacheKey);
    if (cached) return cached;

    // The free ipapi.co endpoint intermittently rate-limits browsers. Keep a
    // second provider so country data is not silently lost for a whole session.
    const providers = [
      {
        url: 'https://ipapi.co/json/',
        parse: (data: any) => ({
          country: data.country_name || this.countryNameFromCode(data.country_code),
          city: data.city || null,
          organization: data.org || null,
        }),
      },
      {
        url: 'https://ipwho.is/',
        parse: (data: any) => ({
          country: data.country || this.countryNameFromCode(data.country_code),
          city: data.city || null,
          organization: data.connection?.org || data.connection?.isp || null,
        }),
      },
    ];

    for (const provider of providers) {
      try {
        const res = await fetch(provider.url, { signal: AbortSignal.timeout(3000) });
        if (!res.ok) continue;
        const geo = provider.parse(await res.json());
        if (!geo.country && !geo.city) continue;
        this.writeCachedGeolocation(cacheKey, geo);
        return geo;
      } catch {
        // Try the fallback provider.
      }
    }
    return null;
  }

  /** Read a still-fresh cached geolocation entry, or null if missing/expired. */
  private readCachedGeolocation(
    cacheKey: string,
  ): { country: string | null; city: string | null; organization: string | null } | null {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        ts: number;
        geo: { country: string | null; city: string | null; organization: string | null };
      };
      if (Date.now() - parsed.ts > GEO_CACHE_TTL_MS) {
        localStorage.removeItem(cacheKey);
        return null;
      }
      return parsed.geo;
    } catch {
      return null;
    }
  }

  /** Persist a geolocation result with a timestamp for TTL enforcement. */
  private writeCachedGeolocation(
    cacheKey: string,
    geo: { country: string | null; city: string | null; organization: string | null },
  ): void {
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), geo }));
    } catch {
      // localStorage may be unavailable (private mode / quota) — ignore
    }
  }

  /** Resolve explicit campaign tags first, then fall back to a plain referrer. */
  private resolveAttribution(referrer?: string, refFromCookie?: string | null): SessionAttribution {
    const stored = this.readAttributionCookie();
    const source =
      referrer ||
      stored?.source ||
      refFromCookie ||
      this.capturedRef ||
      this.getQueryParam('ref') ||
      this.getQueryParam('utm_source') ||
      this.extractReferrerSource(document.referrer);

    return {
      source,
      medium: stored?.medium || this.getQueryParam('utm_medium'),
      campaign: stored?.campaign || this.getQueryParam('utm_campaign'),
      content: stored?.content || this.getQueryParam('utm_content'),
    };
  }

  private readAttributionCookie(): SessionAttribution | null {
    const raw = this.getCookie('analytics_attribution');
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<SessionAttribution>;
      return {
        source: parsed.source || null,
        medium: parsed.medium || null,
        campaign: parsed.campaign || null,
        content: parsed.content || null,
      };
    } catch {
      return null;
    }
  }

  private countryNameFromCode(code: string | null | undefined): string | null {
    if (!code) return null;
    try {
      return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
    } catch {
      return code;
    }
  }

  /**
   * Read a cookie value by name.
   */
  private getCookie(name: string): string | null {
    try {
      const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
      return match ? decodeURIComponent(match[1]) : null;
    } catch {
      return null;
    }
  }

  // ==================== RETRY & SESSION RECOVERY ====================

  /**
   * Execute an async operation with exponential backoff retry.
   * Catches transient errors (network failures, Supabase 520s) and retries.
   * Returns null on final failure — analytics should never break the portfolio.
   *
   * @param fn        The async operation to attempt
   * @param label     Human-readable label for debug logging
   * @param maxRetries Override default MAX_RETRIES (e.g., 1 for heartbeat)
   */
  private async withRetry<T>(
    fn: () => Promise<T>,
    label: string,
    maxRetries: number = MAX_RETRIES,
  ): Promise<T | null> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (err: unknown) {
        const isLast = attempt === maxRetries;
        if (isLast) {
          // Final attempt failed — give up silently
          if (!environment.production) {
            console.warn(`[Analytics] ${label} failed after ${maxRetries + 1} attempts`, err);
          }
          return null;
        }
        // Exponential backoff: 500ms, 1000ms, 2000ms …
        const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    return null;
  }

  /**
   * Check whether a Supabase error is a foreign-key violation (session row deleted).
   * PostgREST returns HTTP 409 with PGRST code 23503 for FK violations.
   */
  private isForeignKeyError(error: { code?: string; message?: string; details?: string }): boolean {
    return (
      error.code === '23503' ||
      error.code === '409' ||
      (error.message || '').includes('foreign key') ||
      (error.details || '').includes('is not present in table')
    );
  }

  /**
   * Recover the analytics session when the stored session ID is stale
   * (e.g., the row was deleted or the FK constraint fails).
   * Creates a fresh session and updates the local state.
   */
  private async recoverSession(): Promise<void> {
    if (this.isRecoveringSession) return;
    this.isRecoveringSession = true;

    try {
      this.clearStoredSession();
      const visitorHash = this.generateVisitorHash();
      const deviceInfo = this.getDeviceInfo();
      // Skip geolocation on recovery to save time
      await this.createNewSession(
        visitorHash,
        this.resolvedReferrerSource,
        deviceInfo,
        null,
        this.resolvedAttribution,
      );
    } finally {
      this.isRecoveringSession = false;
    }
  }

  /**
   * Clear all locally stored session data so a fresh session can be created.
   */
  private clearStoredSession(): void {
    this.sessionId = null;
    this.currentPageViewId = null;
    try {
      localStorage.removeItem('analytics_session_id');
      localStorage.removeItem('analytics_page_count');
      localStorage.removeItem('analytics_session_activity');
    } catch {
      /* localStorage may be unavailable */
    }
  }
}
