-- =============================================
-- Migration: Repair historical analytics data corrupted by the old tracking bugs
-- =============================================
-- Runs once, after fix_analytics_rls_and_rpcs.sql. It reconciles the columns that
-- the previous (broken) anon-UPDATE path left frozen or inflated.

-- 1. Recompute total_page_views from the real page_view row counts.
--    The old createNewSession seeded the counter at 1 and trackPageView then
--    incremented it, so the stored counter was real_views + 1. Rebuild it from
--    the source of truth (never below 1).
UPDATE public.visitor_session vs
SET total_page_views = GREATEST(
  (SELECT COUNT(*) FROM public.page_view pv WHERE pv.session_id = vs.id),
  1
);

-- 2. Repair frozen last_seen_at. Anon UPDATEs silently returned 0 rows, so
--    last_seen_at was stuck at started_at. Advance it to the latest observed
--    activity: the end of the last page view (its created_at + capped duration).
UPDATE public.visitor_session vs
SET last_seen_at = GREATEST(vs.last_seen_at, sub.max_end)
FROM (
  SELECT
    pv.session_id,
    MAX(pv.created_at + make_interval(secs => LEAST(COALESCE(pv.duration_seconds, 0), 3600))) AS max_end
  FROM public.page_view pv
  GROUP BY pv.session_id
) sub
WHERE sub.session_id = vs.id
  AND sub.max_end IS NOT NULL;

-- 3. Re-cap any duration inflated beyond one hour (idle/hidden-tab accumulation).
UPDATE public.page_view
SET duration_seconds = 3600
WHERE duration_seconds > 3600;
