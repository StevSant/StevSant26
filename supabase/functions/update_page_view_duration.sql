-- =========================
-- Supabase function: update_page_view_duration
-- SECURITY DEFINER write RPC for anonymous portfolio tracking.
-- Updates a page view's duration. p_session_id is required and acts as an
-- authorization token, so a third party cannot rewrite arbitrary rows by
-- guessing serial ids. Duration is clamped server-side to [0, 3600] seconds.
-- =========================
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

REVOKE EXECUTE ON FUNCTION public.update_page_view_duration(bigint, uuid, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_page_view_duration(bigint, uuid, int) TO anon, authenticated;
