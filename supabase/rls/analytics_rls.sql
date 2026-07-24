-- =============================================
-- RLS for Analytics Tables (FINAL STATE)
-- =============================================
-- Anonymous portfolio WRITES do NOT use RLS UPDATE policies. They go through
-- SECURITY DEFINER RPCs (run as the function owner) so the tables can stay
-- otherwise locked down:
--   * touch_session(uuid, int, boolean)          -> visitor_session updates
--   * insert_page_view(uuid, text, text, text)   -> page_view inserts (returns id)
--   * update_page_view_duration(bigint, uuid, int) -> page_view duration updates
--   * upsert_element_engagement(...)             -> element_engagement upserts
-- See supabase/functions/{touch_session,insert_page_view,update_page_view_duration,upsert_element_engagement}.sql
-- and supabase/migrations/fix_analytics_rls_and_rpcs.sql / add_element_engagement_and_visitor_detail.sql.

-- Enable RLS
ALTER TABLE visitor_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_view ENABLE ROW LEVEL SECURITY;

-- Realtime UPDATE payloads need the old record too.
ALTER TABLE visitor_session REPLICA IDENTITY FULL;

-- Anonymous users can INSERT (tracking from portfolio).
-- page_view inserts normally go through insert_page_view(); this direct INSERT
-- policy is kept as a safety net for older cached clients during rollout. It is
-- safe because page_view exposes no anon SELECT and no anon UPDATE.
CREATE POLICY "Anon insert visitor_session"
ON visitor_session
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anon insert page_view"
ON page_view
FOR INSERT
WITH CHECK (true);

-- NOTE: the following anon policies were intentionally REMOVED (see migration):
--   * "Anon update visitor_session" / "Anon update page_view"
--     -> writes now flow through the definer RPCs above.
--   * "Anon select own page_view"
--     -> insert_page_view() returns the id, so no anon SELECT is needed, and the
--        open SELECT leaked visitor behaviour.

-- Only authenticated users can SELECT (for dashboard)
CREATE POLICY "Admin read visitor_session"
ON visitor_session
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin read page_view"
ON page_view
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Admin full access for management
CREATE POLICY "Admin delete visitor_session"
ON visitor_session
FOR DELETE
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin delete page_view"
ON page_view
FOR DELETE
USING (auth.uid() IS NOT NULL);

-- ========= cv_download RLS =========
ALTER TABLE cv_download ENABLE ROW LEVEL SECURITY;

-- Insert stays a direct anon INSERT from the client.
CREATE POLICY "Allow anonymous insert cv_download"
ON cv_download FOR INSERT
TO anon
WITH CHECK (true);

-- NOTE: "Allow anon read cv_download" was REMOVED — cv_download must not be
-- publicly readable. Only authenticated dashboard users can read it.
CREATE POLICY "Allow authenticated read cv_download"
ON cv_download FOR SELECT
TO authenticated
USING (true);

-- ========= element_engagement RLS =========
-- Writes go through upsert_element_engagement() SECURITY DEFINER RPC.
ALTER TABLE element_engagement ENABLE ROW LEVEL SECURITY;

ALTER TABLE element_engagement REPLICA IDENTITY FULL;

CREATE POLICY "Admin read element_engagement"
ON element_engagement
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin delete element_engagement"
ON element_engagement
FOR DELETE
USING (auth.uid() IS NOT NULL);
