-- =========================
-- Supabase function: insert_page_view
-- SECURITY DEFINER write RPC for anonymous portfolio tracking.
-- Inserts a page view and returns its new id (so the client never needs an
-- anon SELECT policy on page_view). If the session FK is missing, the 23503
-- error propagates and the client recovers by recreating the session + retrying.
-- =========================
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

REVOKE EXECUTE ON FUNCTION public.insert_page_view(uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.insert_page_view(uuid, text, text, text) TO anon, authenticated;
