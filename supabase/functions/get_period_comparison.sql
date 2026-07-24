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
