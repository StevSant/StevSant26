-- =============================================
-- Migration: Harden analytics RLS + route anon writes through SECURITY DEFINER RPCs
-- =============================================
-- Root problems this fixes:
--   * Anonymous visitors could never UPDATE visitor_session: Postgres applies the
--     SELECT policies to the UPDATE row scan, and visitor_session's only SELECT
--     policy is `auth.uid() IS NOT NULL`. Anon PATCHes returned 204 with 0 rows,
--     so last_seen_at/total_page_views/active-visitors/realtime UPDATEs never worked.
--   * Broad anon `USING (true)` UPDATE/SELECT policies let anyone rewrite or read
--     visitor behaviour.
--   * The get_* analytics functions were SECURITY DEFINER and executable by anon,
--     leaking geo/org data publicly; none pinned search_path.
--   * visitor_session lacked REPLICA IDENTITY FULL, so realtime UPDATE payloads had
--     no `old` record.
--
-- Anonymous portfolio writes now go through three SECURITY DEFINER RPCs that run as
-- the function owner (bypassing the anon SELECT limitation) while keeping the tables
-- otherwise locked down.

-- ---------------------------------------------------------------------------
-- 1. SECURITY DEFINER write RPCs for anonymous tracking
-- ---------------------------------------------------------------------------

-- Touch a session: bump last_seen_at and optionally page-view count / recruiter flag.
CREATE OR REPLACE FUNCTION public.touch_session(
  p_session_id uuid,
  p_page_views int DEFAULT NULL,
  p_is_recruiter boolean DEFAULT NULL
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.visitor_session
  SET last_seen_at = NOW(),
      total_page_views = COALESCE(p_page_views, total_page_views),
      is_potential_recruiter = COALESCE(p_is_recruiter, is_potential_recruiter)
  WHERE id = p_session_id;
$$;

-- Insert a page view and return its new id. If the session FK is missing the
-- 23503 error propagates so the client can recover (recreate the session + retry).
CREATE OR REPLACE FUNCTION public.insert_page_view(
  p_session_id uuid,
  p_page_path text,
  p_page_title text DEFAULT NULL,
  p_referrer text DEFAULT NULL
)
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  INSERT INTO public.page_view (session_id, page_path, page_title, referrer)
  VALUES (p_session_id, p_page_path, p_page_title, p_referrer)
  RETURNING id;
$$;

-- Update a page view's duration. session_id is required and acts as an
-- authorization token so a third party cannot rewrite arbitrary rows by guessing
-- serial ids. Duration is clamped to [0, 3600] server-side.
CREATE OR REPLACE FUNCTION public.update_page_view_duration(
  p_page_view_id bigint,
  p_session_id uuid,
  p_duration int
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.page_view
  SET duration_seconds = LEAST(GREATEST(p_duration, 0), 3600)
  WHERE id = p_page_view_id AND session_id = p_session_id;
$$;

-- Lock the RPCs down to the two roles that need them.
REVOKE EXECUTE ON FUNCTION public.touch_session(uuid, int, boolean) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.insert_page_view(uuid, text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_page_view_duration(bigint, uuid, int) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.touch_session(uuid, int, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.insert_page_view(uuid, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_page_view_duration(bigint, uuid, int) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Drop the over-permissive anon policies
-- ---------------------------------------------------------------------------
-- visitor_session/page_view writes now flow through the definer RPCs above.
DROP POLICY IF EXISTS "Anon update visitor_session" ON public.visitor_session;
DROP POLICY IF EXISTS "Anon update page_view" ON public.page_view;
DROP POLICY IF EXISTS "Anon select own page_view" ON public.page_view;
-- cv_download behaviour must not be publicly readable.
DROP POLICY IF EXISTS "Allow anon read cv_download" ON public.cv_download;

-- NOTE: "Anon insert page_view" is intentionally KEPT. Inserts now go through
-- insert_page_view() (definer), but leaving the direct INSERT policy in place
-- avoids breaking older cached clients during rollout. It is safe because the
-- table exposes no anon SELECT and no anon UPDATE. "Anon insert visitor_session"
-- and the cv_download insert policy are likewise kept (cv_download insert stays
-- a direct INSERT from the client).

-- ---------------------------------------------------------------------------
-- 3. Revoke anon EXECUTE on the admin (dashboard-only) analytics functions
-- ---------------------------------------------------------------------------
-- The portfolio (anon) never calls any get_* function — only the authenticated
-- dashboard does. handle_new_user / notify_analytics_alert are trigger functions
-- and need no direct EXECUTE grant.
REVOKE EXECUTE ON FUNCTION public.get_analytics_summary(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_analytics_comparison(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_analytics_changes_since(timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_unique_visitors(integer, text, text, boolean, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_active_visitor_count(timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_active_visitors(timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_bounce_rate(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_visitor_retention(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_conversion_funnel(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_activity_heatmap(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_content_ranking(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_period_comparison(date, date, date, date) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_anomaly_detection(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_analytics_export(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_visitor_engagement_scores(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.notify_analytics_alert() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_analytics_summary(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_analytics_comparison(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_analytics_changes_since(timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_unique_visitors(integer, text, text, boolean, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_visitor_count(timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_visitors(timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_bounce_rate(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_visitor_retention(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_conversion_funnel(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_activity_heatmap(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_content_ranking(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_period_comparison(date, date, date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_anomaly_detection(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_analytics_export(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_visitor_engagement_scores(integer) TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. Pin search_path on every analytics function (17 existing + 3 new)
-- ---------------------------------------------------------------------------
ALTER FUNCTION public.get_analytics_summary(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_analytics_comparison(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_analytics_changes_since(timestamptz) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_unique_visitors(integer, text, text, boolean, text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_active_visitor_count(timestamptz) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_active_visitors(timestamptz) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_bounce_rate(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_visitor_retention(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_conversion_funnel(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_activity_heatmap(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_content_ranking(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_period_comparison(date, date, date, date) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_anomaly_detection(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_analytics_export(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_visitor_engagement_scores(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_new_user() SET search_path = public, pg_temp;
ALTER FUNCTION public.notify_analytics_alert() SET search_path = public, pg_temp;
ALTER FUNCTION public.touch_session(uuid, int, boolean) SET search_path = public, pg_temp;
ALTER FUNCTION public.insert_page_view(uuid, text, text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.update_page_view_duration(bigint, uuid, int) SET search_path = public, pg_temp;
-- Non-analytics trigger function flagged by the Supabase linter for the same issue.
ALTER FUNCTION public.generate_entity_code() SET search_path = public, pg_temp;

-- ---------------------------------------------------------------------------
-- 5. REPLICA IDENTITY FULL so realtime UPDATE payloads include the old record
-- ---------------------------------------------------------------------------
ALTER TABLE public.visitor_session REPLICA IDENTITY FULL;

-- ---------------------------------------------------------------------------
-- 6. Enable RLS on two tables that were missing it
-- ---------------------------------------------------------------------------
ALTER TABLE public.language ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read language" ON public.language;
CREATE POLICY "Public read language"
ON public.language
FOR SELECT
USING (true);
DROP POLICY IF EXISTS "Admin write language" ON public.language;
CREATE POLICY "Admin write language"
ON public.language
FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

ALTER TABLE public.document_translation ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read document_translation" ON public.document_translation;
CREATE POLICY "Public read document_translation"
ON public.document_translation
FOR SELECT
USING (true);
DROP POLICY IF EXISTS "Admin write document_translation" ON public.document_translation;
CREATE POLICY "Admin write document_translation"
ON public.document_translation
FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);
