/**
 * Visitor Session entity
 * Represents a unique visitor's browsing session on the portfolio
 */
export interface VisitorSession {
  id: string;
  visitor_hash: string;
  started_at: string;
  last_seen_at: string;
  total_page_views: number;
  referrer_source: string | null;
  is_potential_recruiter: boolean;
  user_agent: string | null;
  device_type: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  organization: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  landing_path?: string | null;
}

/**
 * Page View entity
 * Represents a single page visit within a session
 */
export interface PageView {
  id: number;
  session_id: string;
  page_path: string;
  page_title: string | null;
  referrer: string | null;
  duration_seconds: number;
  created_at: string;
}

/**
 * Analytics Summary DTO
 * Aggregated analytics data returned by the Supabase function
 */
export interface AnalyticsSummary {
  total_views: number;
  unique_visitors: number;
  potential_recruiters: number;
  views_today: number;
  visitors_today: number;
  top_pages: TopPage[] | null;
  top_referrers: TopReferrer[] | null;
  device_breakdown: DeviceBreakdown[] | null;
  browser_breakdown: BrowserBreakdown[] | null;
  daily_views: DailyView[] | null;
  recruiter_sessions: RecruiterSession[] | null;
  avg_session_duration: number;
  cv_downloads_total: number;
  cv_downloads_today: number;
  cv_downloads_breakdown: CvDownloadBreakdown[] | null;
  language_breakdown: LanguageBreakdown[] | null;
  country_breakdown: CountryBreakdown[] | null;
}

export interface TopPage {
  page_path: string;
  views: number;
  avg_duration: number;
}

export interface TopReferrer {
  referrer_source: string;
  visits: number;
}

export interface DeviceBreakdown {
  device_type: string;
  count: number;
}

export interface BrowserBreakdown {
  browser: string;
  count: number;
}

export interface DailyView {
  date: string;
  views: number;
}

export interface RecruiterSession {
  id: string;
  referrer_source: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  organization: string | null;
  started_at: string;
  total_page_views: number;
  pages_visited: { page_path: string; created_at: string; duration_seconds: number }[] | null;
}

export interface CvDownloadBreakdown {
  file_name: string;
  language: string;
  downloads: number;
}

export interface LanguageBreakdown {
  browser_language: string;
  count: number;
}

export interface CountryBreakdown {
  country: string;
  count: number;
}

/**
 * Unique Visitor DTO
 * Aggregated data for a unique visitor (grouped by visitor_hash)
 */
export interface UniqueVisitor {
  visitor_hash: string;
  total_sessions: number;
  total_page_views: number;
  first_visit: string;
  last_visit: string;
  avg_session_duration: number;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  organization: string | null;
  is_potential_recruiter: boolean;
  referrer_sources: string[];
  attributions?: VisitorAttribution[];
  unique_pages_visited: string[];
  session_history: VisitorSessionDetail[] | null;
  page_time_breakdown: PageTimeBreakdown[] | null;
}

/** Campaign/referral metadata captured from the landing URL. */
export interface VisitorAttribution {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
}

/**
 * Individual session detail within a visitor's history
 */
export interface VisitorSessionDetail {
  id: string;
  started_at: string;
  last_seen_at: string;
  referrer_source: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  session_device_type: string | null;
  session_page_views: number;
  session_duration: number;
  pages: SessionPageView[] | null;
}

/**
 * A single page view within a session
 */
export interface SessionPageView {
  page_path: string;
  page_title: string | null;
  created_at: string;
  duration_seconds: number;
}

/**
 * Per-page time breakdown across all sessions for a visitor
 */
export interface PageTimeBreakdown {
  page_path: string;
  visit_count: number;
  total_time: number;
  avg_time: number;
}

export interface AnalyticsPeriodKpis {
  total_views: number;
  unique_visitors: number;
  potential_recruiters: number;
  cv_downloads: number;
  avg_session_duration: number;
}

export interface AnalyticsComparison {
  current: AnalyticsPeriodKpis;
  previous: AnalyticsPeriodKpis;
}

export interface BounceRateData {
  total_sessions: number;
  bounced_sessions: number;
  bounce_rate: number;
  daily: BounceRateDaily[] | null;
}

export interface BounceRateDaily {
  day: string;
  total: number;
  bounced: number;
  rate: number;
}

export interface VisitorRetentionData {
  total_visitors: number;
  new_visitors: number;
  returning_visitors: number;
  return_rate: number;
  avg_sessions_returning: number | null;
  daily: RetentionDaily[] | null;
}

export interface RetentionDaily {
  day: string;
  total: number;
  new_count: number;
  returning_count: number;
}

export interface ConversionFunnelData {
  stages: FunnelStage[];
  total_visitors: number;
}

export interface FunnelStage {
  name: string;
  count: number;
  label: string;
}

export interface ActiveVisitor {
  session_id: string;
  visitor_hash: string;
  last_seen_at: string;
  started_at: string;
  total_page_views: number;
  referrer_source: string | null;
  country: string | null;
  city: string | null;
  organization: string | null;
  device_type: string;
  browser: string | null;
  is_potential_recruiter: boolean;
  current_page: string | null;
}

export type InterestElementType = 'project' | 'skill' | 'experience' | 'education' | 'cta';

/** Aggregated interest signal for a visitor (from element_engagement) */
export interface VisitorInterest {
  element_type: InterestElementType;
  element_key: string;
  element_label: string | null;
  hover_ms: number;
  visible_ms: number;
  click_count: number;
  total_ms: number;
  last_engaged_at: string | null;
  page_paths: string[] | null;
}

/** Full visitor detail returned by get_visitor_detail */
export interface VisitorDetail {
  visitor_hash: string;
  total_sessions: number;
  total_page_views: number;
  first_visit: string | null;
  last_visit: string | null;
  avg_session_duration: number;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  organization: string | null;
  is_potential_recruiter: boolean;
  referrer_sources: string[];
  attributions?: VisitorAttribution[];
  is_active: boolean;
  active_session_id: string | null;
  current_page: string | null;
  session_history: VisitorSessionDetail[] | null;
  interests: VisitorInterest[] | null;
}

/** Pending engagement delta flushed from the track-interest directive */
export interface ElementEngagementDelta {
  pagePath: string;
  elementType: InterestElementType;
  elementKey: string;
  elementLabel?: string | null;
  hoverMs: number;
  visibleMs: number;
  clickCount: number;
}

export interface HeatmapCell {
  day_of_week: number;
  hour_of_day: number;
  count: number;
}

export interface EngagementScoresData {
  visitors: EngagedVisitor[];
  distribution: {
    high: number;
    medium: number;
    low: number;
  };
  avg_score: number;
}

export interface EngagedVisitor {
  visitor_hash: string;
  engagement_score: number;
  session_count: number;
  total_views: number;
  max_unique_pages: number;
  avg_duration_secs: number;
  is_recruiter: boolean;
  downloaded_cv: boolean;
  country: string | null;
  city: string | null;
  organization: string | null;
  device_type: string;
  referrer_source: string | null;
  last_seen_at: string;
}

export interface ContentRankingItem {
  page_path: string;
  content_score: number;
  view_count: number;
  unique_visitors: number;
  avg_duration: number;
  recruiter_views: number;
  cv_downloads_after: number;
}

export interface PeriodComparisonData {
  period_a: PeriodMetrics;
  period_b: PeriodMetrics;
  daily_a: DayViews[];
  daily_b: DayViews[];
}

export interface PeriodMetrics {
  total_views: number;
  unique_visitors: number;
  recruiters: number;
  cv_downloads: number;
  avg_duration: number | null;
  bounce_rate: number | null;
}

export interface DayViews {
  day: string;
  views: number;
}

export interface AnomalyDetectionData {
  baseline: {
    avg_views: number;
    stddev_views: number;
    avg_visitors: number;
    stddev_visitors: number;
  };
  daily_anomalies: DailyAnomaly[];
  referrer_bursts: ReferrerBurst[];
  geo_bursts: GeoBurst[];
}

export interface DailyAnomaly {
  day: string;
  views: number;
  visitors: number;
  recruiters: number;
  views_anomaly: 'spike' | 'drop' | null;
  visitors_anomaly: 'spike' | 'drop' | null;
}

export interface ReferrerBurst {
  referrer_source: string;
  day: string;
  session_count: number;
}

export interface GeoBurst {
  country: string;
  day: string;
  visitor_count: number;
}

export interface AnalyticsExportData {
  period: { start: string; end: string; days: number };
  kpis: {
    total_views: number;
    unique_visitors: number;
    potential_recruiters: number;
    cv_downloads: number;
    avg_session_duration: number;
    bounce_rate: number;
  };
  daily_views: DayViews[];
  top_pages: { page_path: string; views: number; unique_visitors: number; avg_duration: number }[];
  top_referrers: { source: string; visits: number }[];
  countries: { country: string; visitors: number }[];
  devices: { device: string; count: number }[];
}
