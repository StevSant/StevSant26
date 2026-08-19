-- =========================
-- Supabase function: get_unique_visitors
-- Returns a list of unique visitors with aggregated session data
-- Supports filtering by device, referrer, recruiter status, country, campaign
-- Includes full session history, attribution and per-page time breakdown
-- =========================
DROP FUNCTION IF EXISTS get_unique_visitors(INT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, INT, INT);

CREATE OR REPLACE FUNCTION get_unique_visitors(
  p_days INT DEFAULT 30,
  p_device_type TEXT DEFAULT NULL,
  p_referrer TEXT DEFAULT NULL,
  p_is_recruiter BOOLEAN DEFAULT NULL,
  p_country TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL,
  p_limit INT DEFAULT 100,
  p_offset INT DEFAULT 0,
  p_campaign TEXT DEFAULT NULL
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
      (array_agg(vs.device_type ORDER BY vs.started_at DESC))[1] as device_type,
      (array_agg(vs.browser ORDER BY vs.started_at DESC))[1] as browser,
      (array_agg(vs.os ORDER BY vs.started_at DESC))[1] as os,
      (array_agg(vs.country ORDER BY vs.started_at DESC))[1] as country,
      (array_agg(vs.city ORDER BY vs.started_at DESC))[1] as city,
      (array_agg(vs.organization ORDER BY vs.started_at DESC))[1] as organization,
      bool_or(vs.is_potential_recruiter) as is_potential_recruiter,
      (
        SELECT COALESCE(json_agg(DISTINCT sub_ref), '[]'::json)
        FROM unnest(array_agg(vs.referrer_source)) as sub_ref
        WHERE sub_ref IS NOT NULL AND sub_ref != ''
      ) as referrer_sources,
      (
        SELECT COALESCE(jsonb_agg(DISTINCT jsonb_build_object(
          'source', NULLIF(vs2.utm_source, ''),
          'medium', NULLIF(vs2.utm_medium, ''),
          'campaign', NULLIF(vs2.utm_campaign, ''),
          'content', NULLIF(vs2.utm_content, '')
        )), '[]'::jsonb)
        FROM visitor_session vs2
        WHERE vs2.visitor_hash = vs.visitor_hash
          AND vs2.started_at >= start_date
          AND (
            NULLIF(vs2.utm_source, '') IS NOT NULL
            OR NULLIF(vs2.utm_medium, '') IS NOT NULL
            OR NULLIF(vs2.utm_campaign, '') IS NOT NULL
            OR NULLIF(vs2.utm_content, '') IS NOT NULL
          )
      ) as attributions,
      (
        SELECT COALESCE(json_agg(DISTINCT pv.page_path), '[]'::json)
        FROM page_view pv
        WHERE pv.session_id = ANY(array_agg(vs.id))
      ) as unique_pages_visited,
      (
        SELECT COALESCE(json_agg(row_to_json(sh) ORDER BY sh.started_at DESC), '[]'::json)
        FROM (
          SELECT
            vs2.id,
            vs2.started_at,
            vs2.last_seen_at,
            vs2.referrer_source,
            vs2.utm_source,
            vs2.utm_medium,
            vs2.utm_campaign,
            vs2.utm_content,
            vs2.device_type as session_device_type,
            vs2.total_page_views as session_page_views,
            COALESCE(
              (SELECT SUM(COALESCE(pv3.duration_seconds, 0))
               FROM page_view pv3 WHERE pv3.session_id = vs2.id), 0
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
      (
        SELECT COALESCE(json_agg(row_to_json(ptb) ORDER BY ptb.total_time DESC), '[]'::json)
        FROM (
          SELECT
            pv5.page_path,
            COUNT(*) as visit_count,
            SUM(COALESCE(pv5.duration_seconds, 0)) as total_time,
            COALESCE(
              ROUND(AVG(CASE WHEN pv5.duration_seconds > 0 THEN pv5.duration_seconds ELSE NULL END)::numeric, 0), 0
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
      AND (p_campaign IS NULL OR vs.utm_campaign ILIKE ('%' || p_campaign || '%'))
      AND (
        p_search IS NULL
        OR vs.country ILIKE ('%' || p_search || '%')
        OR vs.city ILIKE ('%' || p_search || '%')
        OR vs.referrer_source ILIKE ('%' || p_search || '%')
        OR vs.utm_source ILIKE ('%' || p_search || '%')
        OR vs.utm_medium ILIKE ('%' || p_search || '%')
        OR vs.utm_campaign ILIKE ('%' || p_search || '%')
        OR vs.utm_content ILIKE ('%' || p_search || '%')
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
