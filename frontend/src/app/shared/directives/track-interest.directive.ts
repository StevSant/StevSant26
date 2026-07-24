import {
  Directive,
  ElementRef,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  inject,
  input,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AnalyticsTrackingService } from '@core/services/analytics-tracking.service';
import { InterestElementType } from '@core/models/entities/analytics.model';
import { INTEREST_MIN_ENGAGEMENT_MS } from '@shared/config/analytics.config';

/**
 * Tracks hover dwell, viewport visibility dwell, and clicks on curated
 * portfolio elements for interest analytics.
 *
 * Usage:
 *   <div appTrackInterest trackType="project" [trackKey]="project.id" [trackLabel]="title">
 */
@Directive({
  selector: '[appTrackInterest]',
  standalone: true,
})
export class TrackInterestDirective implements OnInit, OnDestroy {
  private el = inject(ElementRef<HTMLElement>);
  private analytics = inject(AnalyticsTrackingService);
  private platformId = inject(PLATFORM_ID);

  /** Element category: project | skill | experience | education | cta */
  trackType = input.required<InterestElementType>();

  /** Stable id/slug for the element */
  trackKey = input.required<string>();

  /** Human-readable label captured at engagement time */
  trackLabel = input<string | null>(null);

  private observer?: IntersectionObserver;
  private hoverStart: number | null = null;
  private visibleStart: number | null = null;
  private pendingHoverMs = 0;
  private pendingVisibleMs = 0;
  private pendingClicks = 0;
  private boundPointerEnter = () => this.onPointerEnter();
  private boundPointerLeave = () => this.onPointerLeave();
  private boundClick = () => this.onClick();
  private boundVisibility = () => this.onDocVisibility();

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const element = this.el.nativeElement;
    element.addEventListener('pointerenter', this.boundPointerEnter);
    element.addEventListener('pointerleave', this.boundPointerLeave);
    element.addEventListener('click', this.boundClick);
    document.addEventListener('visibilitychange', this.boundVisibility);

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (this.visibleStart === null) {
              this.visibleStart = Date.now();
            }
          } else {
            this.accumulateVisible();
          }
        }
      },
      { threshold: 0.35 },
    );
    this.observer.observe(element);
  }

  ngOnDestroy(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.accumulateHover();
    this.accumulateVisible();
    this.flushPending();

    const element = this.el.nativeElement;
    element.removeEventListener('pointerenter', this.boundPointerEnter);
    element.removeEventListener('pointerleave', this.boundPointerLeave);
    element.removeEventListener('click', this.boundClick);
    document.removeEventListener('visibilitychange', this.boundVisibility);
    this.observer?.disconnect();
  }

  private onPointerEnter(): void {
    this.hoverStart = Date.now();
  }

  private onPointerLeave(): void {
    this.accumulateHover();
    this.flushPending();
  }

  private onClick(): void {
    this.pendingClicks += 1;
    this.flushPending();
  }

  private onDocVisibility(): void {
    if (document.visibilityState === 'hidden') {
      this.accumulateHover();
      this.accumulateVisible();
      this.flushPending();
    }
  }

  private accumulateHover(): void {
    if (this.hoverStart === null) return;
    this.pendingHoverMs += Date.now() - this.hoverStart;
    this.hoverStart = null;
  }

  private accumulateVisible(): void {
    if (this.visibleStart === null) return;
    this.pendingVisibleMs += Date.now() - this.visibleStart;
    this.visibleStart = null;
  }

  private flushPending(): void {
    const hoverMs = this.pendingHoverMs;
    const visibleMs = this.pendingVisibleMs;
    const clickCount = this.pendingClicks;

    const meaningful =
      clickCount > 0 ||
      hoverMs >= INTEREST_MIN_ENGAGEMENT_MS ||
      visibleMs >= INTEREST_MIN_ENGAGEMENT_MS;

    if (!meaningful) {
      return;
    }

    this.pendingHoverMs = 0;
    this.pendingVisibleMs = 0;
    this.pendingClicks = 0;

    this.analytics.trackElementEngagement({
      pagePath: typeof window !== 'undefined' ? window.location.pathname || '/' : '/',
      elementType: this.trackType(),
      elementKey: String(this.trackKey()),
      elementLabel: this.trackLabel(),
      hoverMs,
      visibleMs,
      clickCount,
    });
  }
}
