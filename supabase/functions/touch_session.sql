-- =========================
-- Supabase function: touch_session
-- SECURITY DEFINER write RPC for anonymous portfolio tracking.
-- Bumps last_seen_at and optionally the page-view count / recruiter flag.
-- Needed because anon has no SELECT policy on visitor_session, so a direct
-- anon UPDATE scans 0 rows. Runs as the function owner to bypass that.
-- =========================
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
      ended_at = NULL,
      total_page_views = COALESCE(p_page_views, total_page_views),
      is_potential_recruiter = COALESCE(p_is_recruiter, is_potential_recruiter)
  WHERE id = p_session_id;
$$;

REVOKE EXECUTE ON FUNCTION public.touch_session(uuid, int, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.touch_session(uuid, int, boolean) TO anon, authenticated;
