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
