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
