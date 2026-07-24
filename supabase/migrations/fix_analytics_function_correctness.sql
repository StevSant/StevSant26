-- =============================================
-- Migration: Fix analytics RPC correctness bugs
-- =============================================
-- Fixes verified SQL correctness issues in the analytics functions:
--   1. JOIN fanout inflating session-level metrics (bounce_rate, avg session
--      duration) in get_period_comparison and get_analytics_export.
--   2. cv_download JOIN fanout inflating view_count / avg_duration in
--      get_content_ranking.
--   3. Unified session-duration definition (SUM of page_view.duration_seconds per
--      session, excluding zero-total sessions) across all analytics functions.
--   4. Unified daily/"today" bucketing to America/Guayaquil local time.
--   5. Missing device_type filter on the export devices breakdown.
--   6. Missing idx_visitor_session_last_seen_at index.
--   7. Pagination params on get_unique_visitors.
--
-- NOTE: CREATE OR REPLACE FUNCTION resets non-specified attributes to their
-- defaults, so every function below re-declares SET search_path = public, pg_temp
-- (previously applied via ALTER FUNCTION in fix_analytics_rls_and_rpcs.sql).
-- SECURITY (DEFINER/INVOKER) and volatility are preserved per function.
-- Grants from the prior migration are unaffected because the function signatures
-- are unchanged — except get_unique_visitors, whose new signature is re-granted
-- explicitly at the end.

-- ---------------------------------------------------------------------------
-- Missing index
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_visitor_session_last_seen_at ON public.visitor_session(last_seen_at);

-- ---------------------------------------------------------------------------
-- 1. get_period_comparison — fix JOIN fanout + summed-duration + timezone
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_period_comparison(
  p_start_a date,
  p_end_a date,
  p_start_b date,
  p_end_b date
)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
  tz CONSTANT text := 'America/Guayaquil';
BEGIN
  -- Session-level metrics (bounce_rate, avg session duration) are computed from a
  -- sessions-only CTE, one row per session, to avoid the page_view/cv_download
  -- JOIN fanout that previously multiplied each session by its page-view count.
  -- Page-view and CV-download counts are computed separately and joined as scalars.
  WITH sess_a AS (
    SELECT
      vs.id,
      vs.visitor_hash,
      vs.is_potential_recruiter,
      vs.total_page_views,
      COALESCE((SELECT SUM(COALESCE(pv.duration_seconds, 0))
                FROM public.page_view pv WHERE pv.session_id = vs.id), 0) AS session_dur
    FROM public.visitor_session vs
    WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_a AND p_end_a
  ),
  sess_b AS (
    SELECT
      vs.id,
      vs.visitor_hash,
      vs.is_potential_recruiter,
      vs.total_page_views,
      COALESCE((SELECT SUM(COALESCE(pv.duration_seconds, 0))
                FROM public.page_view pv WHERE pv.session_id = vs.id), 0) AS session_dur
    FROM public.visitor_session vs
    WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_b AND p_end_b
  ),
  period_a AS (
    SELECT
      (SELECT COUNT(*) FROM public.page_view pv
         JOIN public.visitor_session vs ON vs.id = pv.session_id
         WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_a AND p_end_a) AS total_views,
      COUNT(DISTINCT s.visitor_hash) AS unique_visitors,
      COUNT(DISTINCT s.visitor_hash) FILTER (WHERE s.is_potential_recruiter) AS recruiters,
      (SELECT COUNT(*) FROM public.cv_download cd
         JOIN public.visitor_session vs ON vs.id = cd.session_id
         WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_a AND p_end_a) AS cv_downloads,
      COALESCE(ROUND(AVG(s.session_dur) FILTER (WHERE s.session_dur > 0))::integer, 0) AS avg_duration,
      ROUND(COUNT(*) FILTER (WHERE s.total_page_views <= 1)::numeric / NULLIF(COUNT(*), 0)::numeric * 100, 1) AS bounce_rate
    FROM sess_a s
  ),
  period_b AS (
    SELECT
      (SELECT COUNT(*) FROM public.page_view pv
         JOIN public.visitor_session vs ON vs.id = pv.session_id
         WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_b AND p_end_b) AS total_views,
      COUNT(DISTINCT s.visitor_hash) AS unique_visitors,
      COUNT(DISTINCT s.visitor_hash) FILTER (WHERE s.is_potential_recruiter) AS recruiters,
      (SELECT COUNT(*) FROM public.cv_download cd
         JOIN public.visitor_session vs ON vs.id = cd.session_id
         WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_b AND p_end_b) AS cv_downloads,
      COALESCE(ROUND(AVG(s.session_dur) FILTER (WHERE s.session_dur > 0))::integer, 0) AS avg_duration,
      ROUND(COUNT(*) FILTER (WHERE s.total_page_views <= 1)::numeric / NULLIF(COUNT(*), 0)::numeric * 100, 1) AS bounce_rate
    FROM sess_b s
  ),
  daily_a AS (
    SELECT (vs.started_at AT TIME ZONE tz)::date AS day, COUNT(pv.id) AS views
    FROM public.visitor_session vs
    LEFT JOIN public.page_view pv ON pv.session_id = vs.id
    WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_a AND p_end_a
    GROUP BY (vs.started_at AT TIME ZONE tz)::date
  ),
  daily_b AS (
    SELECT (vs.started_at AT TIME ZONE tz)::date AS day, COUNT(pv.id) AS views
    FROM public.visitor_session vs
    LEFT JOIN public.page_view pv ON pv.session_id = vs.id
    WHERE (vs.started_at AT TIME ZONE tz)::date BETWEEN p_start_b AND p_end_b
    GROUP BY (vs.started_at AT TIME ZONE tz)::date
  )
  SELECT json_build_object(
    'period_a', (SELECT row_to_json(period_a) FROM period_a),
    'period_b', (SELECT row_to_json(period_b) FROM period_b),
    'daily_a', (SELECT COALESCE(json_agg(json_build_object('day', day, 'views', views) ORDER BY day), '[]'::json) FROM daily_a),
    'daily_b', (SELECT COALESCE(json_agg(json_build_object('day', day, 'views', views) ORDER BY day), '[]'::json) FROM daily_b)
  ) INTO result;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. get_analytics_export — fix JOIN fanout + summed-duration + devices filter
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_analytics_export(p_days integer DEFAULT 30)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
BEGIN
  SELECT json_build_object(
    'period', json_build_object(
      'start', (NOW() - (p_days || ' days')::interval)::date,
      'end', NOW()::date,
      'days', p_days
    ),
    'kpis', (
      -- Session-level metrics are computed from a sessions-only CTE (one row per
      -- session) so bounce_rate and avg_session_duration are not inflated by the
      -- page_view JOIN fanout. Page-view and CV-download counts are scalar subqueries.
      WITH sess AS (
        SELECT
          vs.id,
          vs.visitor_hash,
          vs.is_potential_recruiter,
          vs.total_page_views,
          COALESCE((SELECT SUM(COALESCE(pv.duration_seconds, 0))
                    FROM public.page_view pv WHERE pv.session_id = vs.id), 0) AS session_dur
        FROM public.visitor_session vs
        WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
      )
      SELECT json_build_object(
        'total_views', (SELECT COUNT(*) FROM public.page_view pv
                          JOIN public.visitor_session vs ON vs.id = pv.session_id
                          WHERE vs.started_at >= NOW() - (p_days || ' days')::interval),
        'unique_visitors', COUNT(DISTINCT s.visitor_hash),
        'potential_recruiters', COUNT(DISTINCT s.visitor_hash) FILTER (WHERE s.is_potential_recruiter),
        'cv_downloads', (SELECT COUNT(*) FROM public.cv_download cd JOIN public.visitor_session vs2 ON vs2.id = cd.session_id WHERE vs2.started_at >= NOW() - (p_days || ' days')::interval),
        'avg_session_duration', COALESCE(ROUND(AVG(s.session_dur) FILTER (WHERE s.session_dur > 0))::integer, 0),
        'bounce_rate', ROUND(COUNT(*) FILTER (WHERE s.total_page_views <= 1)::numeric / NULLIF(COUNT(*), 0)::numeric * 100, 1)
      )
      FROM sess s
    ),
    'daily_views', (
      SELECT COALESCE(json_agg(json_build_object('date', day, 'views', views) ORDER BY day), '[]'::json)
      FROM (
        SELECT (vs.started_at AT TIME ZONE 'America/Guayaquil')::date AS day, COUNT(DISTINCT pv.id) AS views
        FROM public.visitor_session vs
        LEFT JOIN public.page_view pv ON pv.session_id = vs.id
        WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
        GROUP BY (vs.started_at AT TIME ZONE 'America/Guayaquil')::date
      ) dv
    ),
    'top_pages', (
      SELECT COALESCE(json_agg(json_build_object(
        'page_path', page_path, 'views', view_count,
        'unique_visitors', uniq, 'avg_duration', avg_dur
      ) ORDER BY view_count DESC), '[]'::json)
      FROM (
        SELECT pv.page_path, COUNT(*) AS view_count, COUNT(DISTINCT vs.visitor_hash) AS uniq,
          AVG(pv.duration_seconds) FILTER (WHERE pv.duration_seconds > 0)::integer AS avg_dur
        FROM public.page_view pv
        JOIN public.visitor_session vs ON vs.id = pv.session_id
        WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
        GROUP BY pv.page_path
      ) tp
    ),
    'top_referrers', (
      SELECT COALESCE(json_agg(json_build_object('source', referrer_source, 'visits', cnt) ORDER BY cnt DESC), '[]'::json)
      FROM (
        SELECT referrer_source, COUNT(*) AS cnt
        FROM public.visitor_session
        WHERE started_at >= NOW() - (p_days || ' days')::interval AND referrer_source IS NOT NULL
        GROUP BY referrer_source
      ) tr
    ),
    'countries', (
      SELECT COALESCE(json_agg(json_build_object('country', country, 'visitors', cnt) ORDER BY cnt DESC), '[]'::json)
      FROM (
        SELECT country, COUNT(DISTINCT visitor_hash) AS cnt
        FROM public.visitor_session
        WHERE started_at >= NOW() - (p_days || ' days')::interval AND country IS NOT NULL
        GROUP BY country
      ) gc
    ),
    'devices', (
      SELECT COALESCE(json_agg(json_build_object('device', device_type, 'count', cnt) ORDER BY cnt DESC), '[]'::json)
      FROM (
        SELECT device_type, COUNT(*) AS cnt
        FROM public.visitor_session
        WHERE started_at >= NOW() - (p_days || ' days')::interval AND device_type IS NOT NULL
        GROUP BY device_type
      ) dd
    )
  ) INTO result;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. get_content_ranking — fix cv_download JOIN fanout
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_content_ranking(p_days integer DEFAULT 30)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
BEGIN
  -- Page-view stats are aggregated first, WITHOUT joining cv_download. The old
  -- LEFT JOIN cv_download ON cd.created_at > pv.created_at multiplied each page_view
  -- row by the number of later downloads, inflating view_count and avg_duration.
  -- Post-page-view CV downloads are pre-aggregated separately and joined as a scalar.
  WITH page_metrics AS (
    SELECT
      pv.page_path,
      COUNT(*) AS view_count,
      COUNT(DISTINCT vs.visitor_hash) AS unique_visitors,
      AVG(pv.duration_seconds) FILTER (WHERE pv.duration_seconds > 0)::integer AS avg_duration,
      COUNT(DISTINCT vs.visitor_hash) FILTER (WHERE vs.is_potential_recruiter) AS recruiter_views
    FROM public.page_view pv
    JOIN public.visitor_session vs ON vs.id = pv.session_id
    WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
    GROUP BY pv.page_path
  ),
  downloads_after AS (
    SELECT
      pv.page_path,
      COUNT(DISTINCT cd.id) AS cv_downloads_after
    FROM public.page_view pv
    JOIN public.visitor_session vs ON vs.id = pv.session_id
    JOIN public.cv_download cd ON cd.session_id = pv.session_id AND cd.created_at > pv.created_at
    WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
    GROUP BY pv.page_path
  ),
  scored AS (
    SELECT
      pm.page_path,
      pm.view_count,
      pm.unique_visitors,
      pm.avg_duration,
      pm.recruiter_views,
      COALESCE(da.cv_downloads_after, 0) AS cv_downloads_after,
      (
        LEAST(pm.view_count * 2, 30) +
        LEAST(pm.unique_visitors * 3, 30) +
        CASE WHEN pm.avg_duration > 30 THEN LEAST(pm.avg_duration / 10, 20) ELSE 0 END +
        pm.recruiter_views * 5 +
        COALESCE(da.cv_downloads_after, 0) * 10
      )::integer AS content_score
    FROM page_metrics pm
    LEFT JOIN downloads_after da ON da.page_path = pm.page_path
  )
  SELECT COALESCE(json_agg(json_build_object(
    'page_path', s.page_path,
    'content_score', s.content_score,
    'view_count', s.view_count,
    'unique_visitors', s.unique_visitors,
    'avg_duration', COALESCE(s.avg_duration, 0),
    'recruiter_views', s.recruiter_views,
    'cv_downloads_after', s.cv_downloads_after
  ) ORDER BY s.content_score DESC), '[]'::json)
  INTO result
  FROM scored s;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. get_analytics_comparison — exclude zero-duration sessions from the average
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_analytics_comparison(
  p_days INT DEFAULT 30
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  current_start TIMESTAMPTZ := NOW() - (p_days || ' days')::INTERVAL;
  previous_start TIMESTAMPTZ := NOW() - (2 * p_days || ' days')::INTERVAL;
  previous_end TIMESTAMPTZ := current_start;

  c_total_views BIGINT;
  c_unique_visitors BIGINT;
  c_potential_recruiters BIGINT;
  c_cv_downloads BIGINT;
  c_avg_session_duration NUMERIC;

  p_total_views BIGINT;
  p_unique_visitors BIGINT;
  p_potential_recruiters BIGINT;
  p_cv_downloads BIGINT;
  p_avg_session_duration NUMERIC;
BEGIN
  -- Current period
  SELECT COUNT(*) INTO c_total_views
  FROM page_view WHERE created_at >= current_start;

  SELECT COUNT(DISTINCT visitor_hash) INTO c_unique_visitors
  FROM visitor_session WHERE started_at >= current_start;

  SELECT COUNT(DISTINCT visitor_hash) INTO c_potential_recruiters
  FROM visitor_session WHERE started_at >= current_start AND is_potential_recruiter = TRUE;

  SELECT COUNT(*) INTO c_cv_downloads
  FROM cv_download WHERE created_at >= current_start;

  SELECT COALESCE(ROUND(AVG(session_dur), 0), 0) INTO c_avg_session_duration
  FROM (
    SELECT SUM(COALESCE(pv.duration_seconds, 0)) AS session_dur
    FROM visitor_session vs
    JOIN page_view pv ON pv.session_id = vs.id
    WHERE vs.started_at >= current_start
    GROUP BY vs.id
    HAVING SUM(COALESCE(pv.duration_seconds, 0)) > 0
  ) sub;

  -- Previous period
  SELECT COUNT(*) INTO p_total_views
  FROM page_view WHERE created_at >= previous_start AND created_at < previous_end;

  SELECT COUNT(DISTINCT visitor_hash) INTO p_unique_visitors
  FROM visitor_session WHERE started_at >= previous_start AND started_at < previous_end;

  SELECT COUNT(DISTINCT visitor_hash) INTO p_potential_recruiters
  FROM visitor_session WHERE started_at >= previous_start AND started_at < previous_end AND is_potential_recruiter = TRUE;

  SELECT COUNT(*) INTO p_cv_downloads
  FROM cv_download WHERE created_at >= previous_start AND created_at < previous_end;

  SELECT COALESCE(ROUND(AVG(session_dur), 0), 0) INTO p_avg_session_duration
  FROM (
    SELECT SUM(COALESCE(pv.duration_seconds, 0)) AS session_dur
    FROM visitor_session vs
    JOIN page_view pv ON pv.session_id = vs.id
    WHERE vs.started_at >= previous_start AND vs.started_at < previous_end
    GROUP BY vs.id
    HAVING SUM(COALESCE(pv.duration_seconds, 0)) > 0
  ) sub;

  RETURN json_build_object(
    'current', json_build_object(
      'total_views', c_total_views,
      'unique_visitors', c_unique_visitors,
      'potential_recruiters', c_potential_recruiters,
      'cv_downloads', c_cv_downloads,
      'avg_session_duration', c_avg_session_duration
    ),
    'previous', json_build_object(
      'total_views', p_total_views,
      'unique_visitors', p_unique_visitors,
      'potential_recruiters', p_potential_recruiters,
      'cv_downloads', p_cv_downloads,
      'avg_session_duration', p_avg_session_duration
    )
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. get_visitor_engagement_scores — summed-duration definition (was wall-clock)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_visitor_engagement_scores(p_days integer DEFAULT 30)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
BEGIN
  -- Per-session summed page-view duration, computed once per session, so the
  -- visitor-level average uses the canonical definition (SUM of page_view
  -- durations per session, excluding zero-total sessions) instead of the old
  -- wall-clock last_seen_at - started_at difference.
  WITH sessions AS (
    SELECT
      vs.id,
      vs.visitor_hash,
      vs.total_page_views,
      vs.is_potential_recruiter,
      vs.country,
      vs.city,
      vs.organization,
      vs.device_type,
      vs.referrer_source,
      vs.last_seen_at,
      COALESCE((SELECT SUM(COALESCE(pv.duration_seconds, 0))
                FROM public.page_view pv WHERE pv.session_id = vs.id), 0) AS session_dur,
      (SELECT COUNT(DISTINCT pv.page_path)
       FROM public.page_view pv WHERE pv.session_id = vs.id) AS session_unique_pages,
      EXISTS (SELECT 1 FROM public.cv_download cd WHERE cd.session_id = vs.id) AS session_downloaded_cv
    FROM public.visitor_session vs
    WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
  ),
  visitor_metrics AS (
    SELECT
      s.visitor_hash,
      COUNT(DISTINCT s.id) AS session_count,
      SUM(s.total_page_views) AS total_views,
      MAX(s.session_unique_pages) AS max_unique_pages,
      COALESCE(ROUND(AVG(s.session_dur) FILTER (WHERE s.session_dur > 0))::integer, 0) AS avg_duration_secs,
      BOOL_OR(s.is_potential_recruiter) AS is_recruiter,
      BOOL_OR(s.session_downloaded_cv) AS downloaded_cv,
      MAX(s.country) AS country,
      MAX(s.city) AS city,
      MAX(s.organization) AS organization,
      MAX(s.device_type) AS device_type,
      MAX(s.referrer_source) AS referrer_source,
      MAX(s.last_seen_at) AS last_seen_at
    FROM sessions s
    GROUP BY s.visitor_hash
  ),
  scored AS (
    SELECT
      vm.*,
      (
        LEAST(vm.session_count * 10, 30) +
        LEAST(vm.total_views * 3, 30) +
        LEAST(vm.max_unique_pages * 5, 20) +
        CASE WHEN vm.avg_duration_secs > 60 THEN LEAST(vm.avg_duration_secs / 30, 10) ELSE 0 END +
        CASE WHEN vm.is_recruiter THEN 5 ELSE 0 END +
        CASE WHEN vm.downloaded_cv THEN 5 ELSE 0 END
      )::integer AS engagement_score
    FROM visitor_metrics vm
  )
  SELECT json_build_object(
    'visitors', (
      SELECT COALESCE(json_agg(json_build_object(
        'visitor_hash', s.visitor_hash,
        'engagement_score', s.engagement_score,
        'session_count', s.session_count,
        'total_views', s.total_views,
        'max_unique_pages', s.max_unique_pages,
        'avg_duration_secs', s.avg_duration_secs,
        'is_recruiter', s.is_recruiter,
        'downloaded_cv', s.downloaded_cv,
        'country', s.country,
        'city', s.city,
        'organization', s.organization,
        'device_type', s.device_type,
        'referrer_source', s.referrer_source,
        'last_seen_at', s.last_seen_at
      ) ORDER BY s.engagement_score DESC), '[]'::json)
      FROM scored s
    ),
    'distribution', json_build_object(
      'high', (SELECT COUNT(*) FROM scored WHERE engagement_score >= 50),
      'medium', (SELECT COUNT(*) FROM scored WHERE engagement_score >= 20 AND engagement_score < 50),
      'low', (SELECT COUNT(*) FROM scored WHERE engagement_score < 20)
    ),
    'avg_score', (SELECT ROUND(AVG(engagement_score), 1) FROM scored)
  ) INTO result;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. get_analytics_summary — America/Guayaquil bucketing for daily/today
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_analytics_summary(
  p_days INT DEFAULT 30
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  result JSON;
  start_date TIMESTAMPTZ;
  tz CONSTANT text := 'America/Guayaquil';
  today_local DATE;
BEGIN
  start_date := NOW() - (p_days || ' days')::INTERVAL;
  today_local := (NOW() AT TIME ZONE tz)::date;

  SELECT json_build_object(
    'total_views', (SELECT COUNT(*) FROM page_view WHERE created_at >= start_date),
    'unique_visitors', (SELECT COUNT(DISTINCT visitor_hash) FROM visitor_session WHERE started_at >= start_date),
    'potential_recruiters', (SELECT COUNT(DISTINCT visitor_hash) FROM visitor_session WHERE started_at >= start_date AND is_potential_recruiter = TRUE),
    'views_today', (SELECT COUNT(*) FROM page_view WHERE (created_at AT TIME ZONE tz)::date = today_local),
    'visitors_today', (SELECT COUNT(DISTINCT vs.visitor_hash) FROM visitor_session vs JOIN page_view pv ON pv.session_id = vs.id WHERE (pv.created_at AT TIME ZONE tz)::date = today_local),
    'avg_session_duration', (
      SELECT COALESCE(ROUND(AVG(session_dur)::numeric, 0), 0)
      FROM (
        SELECT SUM(COALESCE(pv.duration_seconds, 0)) as session_dur
        FROM visitor_session vs
        JOIN page_view pv ON pv.session_id = vs.id
        WHERE vs.started_at >= start_date
        GROUP BY vs.id
        HAVING SUM(COALESCE(pv.duration_seconds, 0)) > 0
      ) sub
    ),
    'top_pages', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT page_path, COUNT(*) as views,
               COALESCE(ROUND(AVG(CASE WHEN duration_seconds > 0 THEN duration_seconds ELSE NULL END)::numeric, 0), 0) as avg_duration
        FROM page_view
        WHERE created_at >= start_date
        GROUP BY page_path
        ORDER BY views DESC
        LIMIT 10
      ) t
    ),
    'top_referrers', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT referrer_source, COUNT(*) as visits
        FROM visitor_session
        WHERE started_at >= start_date AND referrer_source IS NOT NULL AND referrer_source != ''
        GROUP BY referrer_source
        ORDER BY visits DESC
        LIMIT 10
      ) t
    ),
    'device_breakdown', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT device_type, COUNT(*) as count
        FROM visitor_session
        WHERE started_at >= start_date AND device_type IS NOT NULL
        GROUP BY device_type
        ORDER BY count DESC
      ) t
    ),
    'browser_breakdown', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT browser, COUNT(*) as count
        FROM visitor_session
        WHERE started_at >= start_date AND browser IS NOT NULL
        GROUP BY browser
        ORDER BY count DESC
        LIMIT 10
      ) t
    ),
    'daily_views', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT (created_at AT TIME ZONE tz)::date as date, COUNT(*) as views
        FROM page_view
        WHERE created_at >= start_date
        GROUP BY (created_at AT TIME ZONE tz)::date
        ORDER BY date ASC
      ) t
    ),
    'recruiter_sessions', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT
          vs.id,
          vs.referrer_source,
          vs.device_type,
          vs.browser,
          vs.os,
          vs.country,
          vs.city,
          vs.organization,
          vs.started_at,
          vs.total_page_views,
          (
            SELECT COALESCE(json_agg(
              json_build_object('page_path', pv.page_path, 'created_at', pv.created_at, 'duration_seconds', COALESCE(pv.duration_seconds, 0))
              ORDER BY pv.created_at ASC
            ), '[]'::json)
            FROM page_view pv
            WHERE pv.session_id = vs.id
          ) as pages_visited
        FROM visitor_session vs
        WHERE vs.is_potential_recruiter = TRUE AND vs.started_at >= start_date
        ORDER BY vs.started_at DESC
        LIMIT 50
      ) t
    ),
    'cv_downloads_total', (
      SELECT COUNT(*) FROM cv_download WHERE created_at >= start_date
    ),
    'cv_downloads_today', (
      SELECT COUNT(*) FROM cv_download WHERE (created_at AT TIME ZONE tz)::date = today_local
    ),
    'cv_downloads_breakdown', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT
          COALESCE(file_name, 'Unknown') as file_name,
          COALESCE(language, 'Unknown') as language,
          COUNT(*) as downloads
        FROM cv_download
        WHERE created_at >= start_date
        GROUP BY file_name, language
        ORDER BY downloads DESC
      ) t
    ),
    'language_breakdown', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT
          COALESCE(split_part(browser_language, '-', 1), 'unknown') as browser_language,
          SUM(cnt)::int as count
        FROM (
          SELECT
            COALESCE(browser_language, 'unknown') as browser_language,
            COUNT(*) as cnt
          FROM visitor_session
          WHERE started_at >= start_date AND browser_language IS NOT NULL
          GROUP BY browser_language
        ) raw
        GROUP BY split_part(browser_language, '-', 1)
        ORDER BY count DESC
        LIMIT 15
      ) t
    ),
    'country_breakdown', (
      SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)
      FROM (
        SELECT
          COALESCE(country, 'Unknown') as country,
          COUNT(*) as count
        FROM visitor_session
        WHERE started_at >= start_date AND country IS NOT NULL
        GROUP BY country
        ORDER BY count DESC
        LIMIT 15
      ) t
    )
  ) INTO result;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. get_bounce_rate — America/Guayaquil daily bucketing
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_bounce_rate(p_days integer DEFAULT 30)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
  tz CONSTANT text := 'America/Guayaquil';
BEGIN
  SELECT json_build_object(
    'total_sessions', COUNT(*),
    'bounced_sessions', COUNT(*) FILTER (WHERE total_page_views <= 1),
    'bounce_rate', CASE
      WHEN COUNT(*) > 0 THEN ROUND((COUNT(*) FILTER (WHERE total_page_views <= 1)::numeric / COUNT(*)::numeric) * 100, 1)
      ELSE 0
    END,
    'daily', (
      SELECT json_agg(daily_data ORDER BY day)
      FROM (
        SELECT
          (started_at AT TIME ZONE tz)::date AS day,
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE total_page_views <= 1) AS bounced,
          CASE WHEN COUNT(*) > 0
            THEN ROUND((COUNT(*) FILTER (WHERE total_page_views <= 1)::numeric / COUNT(*)::numeric) * 100, 1)
            ELSE 0 END AS rate
        FROM public.visitor_session
        WHERE started_at >= NOW() - (p_days || ' days')::interval
        GROUP BY (started_at AT TIME ZONE tz)::date
      ) daily_data
    )
  ) INTO result
  FROM public.visitor_session
  WHERE started_at >= NOW() - (p_days || ' days')::interval;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. get_visitor_retention — America/Guayaquil daily bucketing
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_visitor_retention(p_days integer DEFAULT 30)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
  tz CONSTANT text := 'America/Guayaquil';
BEGIN
  WITH visitor_visits AS (
    SELECT
      visitor_hash,
      COUNT(*) AS session_count,
      MIN(started_at) AS first_visit,
      MAX(started_at) AS last_visit
    FROM public.visitor_session
    GROUP BY visitor_hash
  ),
  period_visitors AS (
    SELECT
      vv.visitor_hash,
      vv.session_count,
      vv.first_visit,
      CASE
        WHEN vv.first_visit >= NOW() - (p_days || ' days')::interval THEN 'new'
        ELSE 'returning'
      END AS visitor_type
    FROM visitor_visits vv
    WHERE EXISTS (
      SELECT 1 FROM public.visitor_session vs
      WHERE vs.visitor_hash = vv.visitor_hash
      AND vs.started_at >= NOW() - (p_days || ' days')::interval
    )
  )
  SELECT json_build_object(
    'total_visitors', COUNT(*),
    'new_visitors', COUNT(*) FILTER (WHERE visitor_type = 'new'),
    'returning_visitors', COUNT(*) FILTER (WHERE visitor_type = 'returning'),
    'return_rate', CASE
      WHEN COUNT(*) > 0 THEN ROUND((COUNT(*) FILTER (WHERE visitor_type = 'returning')::numeric / COUNT(*)::numeric) * 100, 1)
      ELSE 0
    END,
    'avg_sessions_returning', ROUND(AVG(session_count) FILTER (WHERE visitor_type = 'returning'), 1),
    'daily', (
      SELECT json_agg(daily_data ORDER BY day)
      FROM (
        SELECT
          (vs.started_at AT TIME ZONE tz)::date AS day,
          COUNT(DISTINCT vs.visitor_hash) AS total,
          COUNT(DISTINCT vs.visitor_hash) FILTER (WHERE pv.visitor_type = 'new') AS new_count,
          COUNT(DISTINCT vs.visitor_hash) FILTER (WHERE pv.visitor_type = 'returning') AS returning_count
        FROM public.visitor_session vs
        JOIN period_visitors pv ON pv.visitor_hash = vs.visitor_hash
        WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
        GROUP BY (vs.started_at AT TIME ZONE tz)::date
      ) daily_data
    )
  ) INTO result
  FROM period_visitors;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. get_anomaly_detection — America/Guayaquil daily bucketing
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_anomaly_detection(p_days integer DEFAULT 30)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
  tz CONSTANT text := 'America/Guayaquil';
BEGIN
  WITH daily_stats AS (
    SELECT
      (vs.started_at AT TIME ZONE tz)::date AS day,
      COUNT(DISTINCT pv.id) AS views,
      COUNT(DISTINCT vs.visitor_hash) AS visitors,
      COUNT(DISTINCT vs.visitor_hash) FILTER (WHERE vs.is_potential_recruiter) AS recruiters
    FROM public.visitor_session vs
    LEFT JOIN public.page_view pv ON pv.session_id = vs.id
    WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
    GROUP BY (vs.started_at AT TIME ZONE tz)::date
  ),
  stats AS (
    SELECT
      AVG(views) AS avg_views,
      STDDEV_POP(views) AS stddev_views,
      AVG(visitors) AS avg_visitors,
      STDDEV_POP(visitors) AS stddev_visitors
    FROM daily_stats
  ),
  anomalies AS (
    SELECT
      ds.day,
      ds.views,
      ds.visitors,
      ds.recruiters,
      CASE
        WHEN s.stddev_views > 0 AND ds.views > s.avg_views + 2 * s.stddev_views THEN 'spike'
        WHEN s.stddev_views > 0 AND ds.views < GREATEST(0, s.avg_views - 2 * s.stddev_views) THEN 'drop'
        ELSE NULL
      END AS views_anomaly,
      CASE
        WHEN s.stddev_visitors > 0 AND ds.visitors > s.avg_visitors + 2 * s.stddev_visitors THEN 'spike'
        WHEN s.stddev_visitors > 0 AND ds.visitors < GREATEST(0, s.avg_visitors - 2 * s.stddev_visitors) THEN 'drop'
        ELSE NULL
      END AS visitors_anomaly
    FROM daily_stats ds, stats s
  ),
  referrer_anomalies AS (
    SELECT
      vs.referrer_source,
      (vs.started_at AT TIME ZONE tz)::date AS day,
      COUNT(*) AS session_count
    FROM public.visitor_session vs
    WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
      AND vs.referrer_source IS NOT NULL
    GROUP BY vs.referrer_source, (vs.started_at AT TIME ZONE tz)::date
    HAVING COUNT(*) >= 3
  ),
  geo_anomalies AS (
    SELECT
      vs.country,
      (vs.started_at AT TIME ZONE tz)::date AS day,
      COUNT(DISTINCT vs.visitor_hash) AS visitor_count
    FROM public.visitor_session vs
    WHERE vs.started_at >= NOW() - (p_days || ' days')::interval
      AND vs.country IS NOT NULL
    GROUP BY vs.country, (vs.started_at AT TIME ZONE tz)::date
    HAVING COUNT(DISTINCT vs.visitor_hash) >= 3
  )
  SELECT json_build_object(
    'baseline', (SELECT row_to_json(stats) FROM stats),
    'daily_anomalies', (
      SELECT COALESCE(json_agg(json_build_object(
        'day', a.day, 'views', a.views, 'visitors', a.visitors,
        'recruiters', a.recruiters, 'views_anomaly', a.views_anomaly,
        'visitors_anomaly', a.visitors_anomaly
      ) ORDER BY a.day), '[]'::json)
      FROM anomalies a
      WHERE a.views_anomaly IS NOT NULL OR a.visitors_anomaly IS NOT NULL
    ),
    'referrer_bursts', (
      SELECT COALESCE(json_agg(json_build_object(
        'referrer_source', ra.referrer_source, 'day', ra.day, 'session_count', ra.session_count
      ) ORDER BY ra.session_count DESC), '[]'::json)
      FROM referrer_anomalies ra
    ),
    'geo_bursts', (
      SELECT COALESCE(json_agg(json_build_object(
        'country', ga.country, 'day', ga.day, 'visitor_count', ga.visitor_count
      ) ORDER BY ga.visitor_count DESC), '[]'::json)
      FROM geo_anomalies ga
    )
  ) INTO result;

  RETURN result;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. get_unique_visitors — add pagination params (signature change)
-- ---------------------------------------------------------------------------
-- The signature changes (adds p_limit, p_offset), so the old 6-arg function is
-- dropped first. Dropping also avoids an ambiguous-call error between the old
-- 6-arg function and the new 8-arg function invoked with only 6 args.
DROP FUNCTION IF EXISTS public.get_unique_visitors(integer, text, text, boolean, text, text);

CREATE OR REPLACE FUNCTION get_unique_visitors(
  p_days INT DEFAULT 30,
  p_device_type TEXT DEFAULT NULL,
  p_referrer TEXT DEFAULT NULL,
  p_is_recruiter BOOLEAN DEFAULT NULL,
  p_country TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL,
  p_limit INT DEFAULT 100,
  p_offset INT DEFAULT 0
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  result JSON;
  start_date TIMESTAMPTZ;
BEGIN
  start_date := NOW() - (p_days || ' days')::INTERVAL;

  SELECT COALESCE(json_agg(row_to_json(t) ORDER BY t.last_visit DESC), '[]'::json)
  FROM (
    SELECT
      vs.visitor_hash,
      COUNT(DISTINCT vs.id) as total_sessions,
      SUM(vs.total_page_views) as total_page_views,
      MIN(vs.started_at) as first_visit,
      MAX(vs.started_at) as last_visit,
      COALESCE(
        ROUND(
          (SELECT AVG(sub.session_dur)
           FROM (
             SELECT SUM(COALESCE(pv2.duration_seconds, 0)) as session_dur
             FROM page_view pv2
             WHERE pv2.session_id = ANY(array_agg(vs.id))
             GROUP BY pv2.session_id
             HAVING SUM(COALESCE(pv2.duration_seconds, 0)) > 0
           ) sub
          )::numeric, 0
        ), 0
      ) as avg_session_duration,
      -- Pick info from the most recent session
      (array_agg(vs.device_type ORDER BY vs.started_at DESC))[1] as device_type,
      (array_agg(vs.browser ORDER BY vs.started_at DESC))[1] as browser,
      (array_agg(vs.os ORDER BY vs.started_at DESC))[1] as os,
      (array_agg(vs.country ORDER BY vs.started_at DESC))[1] as country,
      (array_agg(vs.city ORDER BY vs.started_at DESC))[1] as city,
      (array_agg(vs.organization ORDER BY vs.started_at DESC))[1] as organization,
      bool_or(vs.is_potential_recruiter) as is_potential_recruiter,
      -- All distinct referrer sources
      (
        SELECT COALESCE(json_agg(DISTINCT sub_ref), '[]'::json)
        FROM unnest(array_agg(vs.referrer_source)) as sub_ref
        WHERE sub_ref IS NOT NULL AND sub_ref != ''
      ) as referrer_sources,
      -- All unique pages visited across sessions
      (
        SELECT COALESCE(json_agg(DISTINCT pv.page_path), '[]'::json)
        FROM page_view pv
        WHERE pv.session_id = ANY(array_agg(vs.id))
      ) as unique_pages_visited,
      -- Full session history (all individual sessions with their page views)
      (
        SELECT COALESCE(json_agg(row_to_json(sh) ORDER BY sh.started_at DESC), '[]'::json)
        FROM (
          SELECT
            vs2.id,
            vs2.started_at,
            vs2.last_seen_at,
            vs2.referrer_source,
            vs2.device_type as session_device_type,
            vs2.total_page_views as session_page_views,
            COALESCE(
              (SELECT SUM(COALESCE(pv3.duration_seconds, 0))
               FROM page_view pv3
               WHERE pv3.session_id = vs2.id), 0
            ) as session_duration,
            (
              SELECT COALESCE(json_agg(
                json_build_object(
                  'page_path', pv4.page_path,
                  'page_title', pv4.page_title,
                  'created_at', pv4.created_at,
                  'duration_seconds', COALESCE(pv4.duration_seconds, 0)
                ) ORDER BY pv4.created_at ASC
              ), '[]'::json)
              FROM page_view pv4
              WHERE pv4.session_id = vs2.id
            ) as pages
          FROM visitor_session vs2
          WHERE vs2.visitor_hash = vs.visitor_hash
            AND vs2.started_at >= start_date
        ) sh
      ) as session_history,
      -- Per-page time breakdown (aggregated across all sessions)
      (
        SELECT COALESCE(json_agg(row_to_json(ptb) ORDER BY ptb.total_time DESC), '[]'::json)
        FROM (
          SELECT
            pv5.page_path,
            COUNT(*) as visit_count,
            SUM(COALESCE(pv5.duration_seconds, 0)) as total_time,
            COALESCE(
              ROUND(
                AVG(CASE WHEN pv5.duration_seconds > 0 THEN pv5.duration_seconds ELSE NULL END)::numeric, 0
              ), 0
            ) as avg_time
          FROM page_view pv5
          WHERE pv5.session_id = ANY(array_agg(vs.id))
          GROUP BY pv5.page_path
        ) ptb
      ) as page_time_breakdown
    FROM visitor_session vs
    WHERE vs.started_at >= start_date
      AND (p_device_type IS NULL OR vs.device_type = p_device_type)
      AND (p_is_recruiter IS NULL OR vs.is_potential_recruiter = p_is_recruiter)
      AND (p_country IS NULL OR vs.country ILIKE ('%' || p_country || '%'))
      AND (p_referrer IS NULL OR vs.referrer_source ILIKE ('%' || p_referrer || '%'))
      AND (
        p_search IS NULL
        OR vs.country ILIKE ('%' || p_search || '%')
        OR vs.city ILIKE ('%' || p_search || '%')
        OR vs.referrer_source ILIKE ('%' || p_search || '%')
        OR vs.browser ILIKE ('%' || p_search || '%')
        OR vs.os ILIKE ('%' || p_search || '%')
        OR vs.device_type ILIKE ('%' || p_search || '%')
        OR vs.organization ILIKE ('%' || p_search || '%')
      )
    GROUP BY vs.visitor_hash
    ORDER BY last_visit DESC
    LIMIT p_limit OFFSET p_offset
  ) t
  INTO result;

  RETURN result;
END;
$$;

-- Re-apply grants for the new signature (the DROP removed the old grants).
REVOKE EXECUTE ON FUNCTION public.get_unique_visitors(integer, text, text, boolean, text, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_unique_visitors(integer, text, text, boolean, text, text, integer, integer) TO authenticated;
