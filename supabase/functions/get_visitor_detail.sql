-- =========================
-- Supabase function: get_visitor_detail
-- Returns full detail for one visitor_hash: profile, sessions/pages, interests.
-- =========================
CREATE OR REPLACE FUNCTION public.get_visitor_detail(p_visitor_hash text)
RETURNS json
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  result json;
BEGIN
  IF p_visitor_hash IS NULL OR btrim(p_visitor_hash) = '' THEN
    RETURN NULL;
  END IF;

  SELECT json_build_object(
    'visitor_hash', p_visitor_hash,
    'total_sessions', COALESCE((
      SELECT COUNT(*)::int FROM visitor_session vs WHERE vs.visitor_hash = p_visitor_hash
    ), 0),
    'total_page_views', COALESCE((
      SELECT SUM(vs.total_page_views)::int FROM visitor_session vs WHERE vs.visitor_hash = p_visitor_hash
    ), 0),
    'first_visit', (
      SELECT MIN(vs.started_at) FROM visitor_session vs WHERE vs.visitor_hash = p_visitor_hash
    ),
    'last_visit', (
      SELECT MAX(vs.last_seen_at) FROM visitor_session vs WHERE vs.visitor_hash = p_visitor_hash
    ),
    'avg_session_duration', COALESCE((
      SELECT ROUND(AVG(sub.session_dur))::int
      FROM (
        SELECT SUM(COALESCE(pv.duration_seconds, 0)) AS session_dur
        FROM visitor_session vs
        JOIN page_view pv ON pv.session_id = vs.id
        WHERE vs.visitor_hash = p_visitor_hash
        GROUP BY vs.id
        HAVING SUM(COALESCE(pv.duration_seconds, 0)) > 0
      ) sub
    ), 0),
    'device_type', (
      SELECT vs.device_type FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
      ORDER BY vs.last_seen_at DESC NULLS LAST LIMIT 1
    ),
    'browser', (
      SELECT vs.browser FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
      ORDER BY vs.last_seen_at DESC NULLS LAST LIMIT 1
    ),
    'os', (
      SELECT vs.os FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
      ORDER BY vs.last_seen_at DESC NULLS LAST LIMIT 1
    ),
    'country', (
      SELECT vs.country FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
      ORDER BY vs.last_seen_at DESC NULLS LAST LIMIT 1
    ),
    'city', (
      SELECT vs.city FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
      ORDER BY vs.last_seen_at DESC NULLS LAST LIMIT 1
    ),
    'organization', (
      SELECT vs.organization FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
      ORDER BY vs.last_seen_at DESC NULLS LAST LIMIT 1
    ),
    'is_potential_recruiter', COALESCE((
      SELECT bool_or(vs.is_potential_recruiter)
      FROM visitor_session vs WHERE vs.visitor_hash = p_visitor_hash
    ), false),
    'referrer_sources', COALESCE((
      SELECT json_agg(DISTINCT vs.referrer_source)
      FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
        AND vs.referrer_source IS NOT NULL AND vs.referrer_source <> ''
    ), '[]'::json),
    'attributions', COALESCE((
      SELECT jsonb_agg(DISTINCT jsonb_build_object(
        'source', NULLIF(vs.utm_source, ''),
        'medium', NULLIF(vs.utm_medium, ''),
        'campaign', NULLIF(vs.utm_campaign, ''),
        'content', NULLIF(vs.utm_content, '')
      ))
      FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
        AND (
          NULLIF(vs.utm_source, '') IS NOT NULL
          OR NULLIF(vs.utm_medium, '') IS NOT NULL
          OR NULLIF(vs.utm_campaign, '') IS NOT NULL
          OR NULLIF(vs.utm_content, '') IS NOT NULL
        )
    ), '[]'::jsonb),
    'is_active', COALESCE((
      SELECT EXISTS (
        SELECT 1 FROM visitor_session vs
        WHERE vs.visitor_hash = p_visitor_hash
          AND vs.last_seen_at >= NOW() - INTERVAL '5 minutes'
          AND vs.ended_at IS NULL
      )
    ), false),
    'active_session_id', (
      SELECT vs.id FROM visitor_session vs
      WHERE vs.visitor_hash = p_visitor_hash
        AND vs.last_seen_at >= NOW() - INTERVAL '5 minutes'
          AND vs.ended_at IS NULL
      ORDER BY vs.last_seen_at DESC
      LIMIT 1
    ),
    'current_page', (
      SELECT pv.page_path
      FROM visitor_session vs
      JOIN page_view pv ON pv.session_id = vs.id
      WHERE vs.visitor_hash = p_visitor_hash
        AND vs.last_seen_at >= NOW() - INTERVAL '5 minutes'
          AND vs.ended_at IS NULL
      ORDER BY pv.created_at DESC
      LIMIT 1
    ),
    'session_history', COALESCE((
      SELECT json_agg(row_to_json(sh) ORDER BY sh.started_at DESC)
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
          vs2.device_type AS session_device_type,
          vs2.total_page_views AS session_page_views,
          COALESCE((
            SELECT SUM(COALESCE(pv3.duration_seconds, 0))
            FROM page_view pv3 WHERE pv3.session_id = vs2.id
          ), 0) AS session_duration,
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
          ) AS pages
        FROM visitor_session vs2
        WHERE vs2.visitor_hash = p_visitor_hash
      ) sh
    ), '[]'::json),
    'interests', COALESCE((
      SELECT json_agg(row_to_json(i) ORDER BY i.total_ms DESC, i.click_count DESC)
      FROM (
        SELECT
          ee.element_type,
          ee.element_key,
          MAX(ee.element_label) AS element_label,
          SUM(ee.hover_ms)::int AS hover_ms,
          SUM(ee.visible_ms)::int AS visible_ms,
          SUM(ee.click_count)::int AS click_count,
          (SUM(ee.hover_ms) + SUM(ee.visible_ms))::int AS total_ms,
          MAX(ee.last_engaged_at) AS last_engaged_at,
          (
            SELECT json_agg(DISTINCT ee2.page_path)
            FROM element_engagement ee2
            JOIN visitor_session vs3 ON vs3.id = ee2.session_id
            WHERE vs3.visitor_hash = p_visitor_hash
              AND ee2.element_type = ee.element_type
              AND ee2.element_key = ee.element_key
          ) AS page_paths
        FROM element_engagement ee
        JOIN visitor_session vs4 ON vs4.id = ee.session_id
        WHERE vs4.visitor_hash = p_visitor_hash
        GROUP BY ee.element_type, ee.element_key
      ) i
    ), '[]'::json)
  )
  INTO result
  FROM visitor_session vs_exists
  WHERE vs_exists.visitor_hash = p_visitor_hash
  LIMIT 1;

  RETURN result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_visitor_detail(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_visitor_detail(text) TO authenticated;
