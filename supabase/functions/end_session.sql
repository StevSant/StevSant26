-- =============================================================
-- end_session: mark a visitor session as closed.
--
-- Called from the tracking service when the visitor's LAST open tab goes
-- away (pagehide). Presence readers (get_active_visitors,
-- get_active_visitor_count) skip sessions with ended_at set, so the live
-- visitor list drops immediately instead of waiting out the 5-minute
-- last_seen_at threshold.
--
-- touch_session() clears ended_at again, so a session that resumes
-- (tab restored, or another tab still open) counts as live once more.
--
-- SECURITY DEFINER: anon has no direct UPDATE on visitor_session. The
-- session id doubles as the authorization token, matching the other
-- tracking RPCs (touch_session, insert_page_view, ...).
-- =============================================================
CREATE OR REPLACE FUNCTION public.end_session(p_session_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  UPDATE public.visitor_session
  SET ended_at = NOW()
  WHERE id = p_session_id
    AND ended_at IS NULL;
$function$;

GRANT EXECUTE ON FUNCTION public.end_session(uuid) TO anon, authenticated;
