-- =============================================================
-- Merge per-tab duplicate visitor sessions (historical repair)
--
-- Before add_session_end_tracking, the session id lived in sessionStorage,
-- which is scoped to a single tab. Every extra tab therefore inserted another
-- visitor_session row for the same person, inflating "Sesiones" and making one
-- visitor look like several.
--
-- This applies the new rule retroactively: for each visitor_hash, sessions that
-- start within SESSION_INACTIVITY_TIMEOUT_MS (30 min) of the running end of the
-- current group — including sessions that overlap outright, i.e. concurrent
-- tabs — collapse into the earliest session of that group.
--
-- Child rows are REASSIGNED, never cascaded away: page_view, cv_download and
-- element_engagement all have ON DELETE CASCADE, so deleting a duplicate before
-- moving its children would destroy real analytics data. The final assertions
-- roll the whole migration back if a single child row goes missing.
-- =============================================================

CREATE SCHEMA IF NOT EXISTS analytics_backup;

-- Backups live outside `public` so PostgREST does not expose visitor data.
CREATE TABLE IF NOT EXISTS analytics_backup.visitor_session_pre_merge AS
  SELECT * FROM public.visitor_session;
CREATE TABLE IF NOT EXISTS analytics_backup.page_view_pre_merge AS
  SELECT * FROM public.page_view;
CREATE TABLE IF NOT EXISTS analytics_backup.cv_download_pre_merge AS
  SELECT * FROM public.cv_download;
CREATE TABLE IF NOT EXISTS analytics_backup.element_engagement_pre_merge AS
  SELECT * FROM public.element_engagement;

DO $$
DECLARE
  pv_before  int;  pv_after  int;
  cv_before  int;  cv_after  int;
  ee_before  int;  ee_after  int;
  ms_before  bigint; ms_after bigint;
  sess_before int; sess_after int;
  collisions int;
BEGIN
  SELECT count(*) INTO pv_before FROM page_view;
  SELECT count(*) INTO cv_before FROM cv_download;
  SELECT count(*) INTO ee_before FROM element_engagement;
  SELECT count(*) INTO sess_before FROM visitor_session;
  SELECT COALESCE(sum(hover_ms + visible_ms + click_count), 0) INTO ms_before FROM element_engagement;

  -- Map every session to the survivor of its group (gaps-and-islands over a
  -- running max end, so overlapping concurrent tabs land in the same island).
  CREATE TEMP TABLE merge_map ON COMMIT DROP AS
  WITH s AS (
    SELECT id, visitor_hash, started_at, COALESCE(last_seen_at, started_at) AS ends_at
    FROM visitor_session
  ), ordered AS (
    SELECT *, max(ends_at) OVER (
      PARTITION BY visitor_hash ORDER BY started_at
      ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ) AS prev_end
    FROM s
  ), flagged AS (
    SELECT *, CASE
      WHEN prev_end IS NULL OR started_at > prev_end + INTERVAL '30 minutes' THEN 1 ELSE 0
    END AS new_grp
    FROM ordered
  ), grouped AS (
    SELECT *, sum(new_grp) OVER (PARTITION BY visitor_hash ORDER BY started_at) AS grp
    FROM flagged
  )
  SELECT id AS dup_id,
         first_value(id) OVER (PARTITION BY visitor_hash, grp ORDER BY started_at, id) AS keep_id
  FROM grouped;

  DELETE FROM merge_map WHERE dup_id = keep_id;

  -- element_engagement is UNIQUE (session_id, page_path, element_type, element_key).
  -- Reassignment is only a plain UPDATE while no two merged sessions touched the
  -- same element; bail out rather than corrupt data if that ever changes.
  SELECT count(*) INTO collisions FROM (
    SELECT m.keep_id, ee.page_path, ee.element_type, ee.element_key
    FROM element_engagement ee
    JOIN merge_map m ON m.dup_id = ee.session_id
    GROUP BY 1, 2, 3, 4
    HAVING count(*) > 1
  ) x;

  IF collisions > 0 THEN
    RAISE EXCEPTION 'element_engagement would collide on % key(s); aborting merge', collisions;
  END IF;

  -- Reassign children onto the surviving session.
  UPDATE page_view pv SET session_id = m.keep_id
  FROM merge_map m WHERE pv.session_id = m.dup_id;

  UPDATE cv_download cd SET session_id = m.keep_id
  FROM merge_map m WHERE cd.session_id = m.dup_id;

  UPDATE element_engagement ee SET session_id = m.keep_id
  FROM merge_map m WHERE ee.session_id = m.dup_id;

  -- Widen the survivor to span the whole group and inherit any detail it lacks.
  WITH agg AS (
    SELECT m.keep_id,
           min(vs.started_at) AS started_at,
           max(COALESCE(vs.last_seen_at, vs.started_at)) AS last_seen_at,
           bool_or(vs.is_potential_recruiter) AS is_potential_recruiter,
           min(vs.referrer_source) FILTER (WHERE vs.referrer_source IS NOT NULL) AS referrer_source,
           min(vs.country) FILTER (WHERE vs.country IS NOT NULL) AS country,
           min(vs.city) FILTER (WHERE vs.city IS NOT NULL) AS city,
           min(vs.organization) FILTER (WHERE vs.organization IS NOT NULL) AS organization
    FROM merge_map m
    JOIN visitor_session vs ON vs.id IN (m.dup_id, m.keep_id)
    GROUP BY m.keep_id
  )
  UPDATE visitor_session vs
  SET started_at = LEAST(vs.started_at, agg.started_at),
      last_seen_at = GREATEST(COALESCE(vs.last_seen_at, vs.started_at), agg.last_seen_at),
      is_potential_recruiter = vs.is_potential_recruiter OR agg.is_potential_recruiter,
      referrer_source = COALESCE(vs.referrer_source, agg.referrer_source),
      country = COALESCE(vs.country, agg.country),
      city = COALESCE(vs.city, agg.city),
      organization = COALESCE(vs.organization, agg.organization)
  FROM agg WHERE vs.id = agg.keep_id;

  DELETE FROM visitor_session WHERE id IN (SELECT dup_id FROM merge_map);

  -- total_page_views drifted from reality via the old counter; resync every row.
  UPDATE visitor_session vs
  SET total_page_views = COALESCE((
    SELECT count(*) FROM page_view pv WHERE pv.session_id = vs.id
  ), 0);

  SELECT count(*) INTO pv_after FROM page_view;
  SELECT count(*) INTO cv_after FROM cv_download;
  SELECT count(*) INTO ee_after FROM element_engagement;
  SELECT count(*) INTO sess_after FROM visitor_session;
  SELECT COALESCE(sum(hover_ms + visible_ms + click_count), 0) INTO ms_after FROM element_engagement;

  -- No analytics data may be lost; only session rows may shrink.
  IF pv_after <> pv_before OR cv_after <> cv_before
     OR ee_after <> ee_before OR ms_after <> ms_before THEN
    RAISE EXCEPTION
      'merge lost child rows: page_view %->%, cv %->%, engagement %->%, engagement_ms %->%',
      pv_before, pv_after, cv_before, cv_after, ee_before, ee_after, ms_before, ms_after;
  END IF;

  IF sess_after > sess_before THEN
    RAISE EXCEPTION 'session count grew: %->%', sess_before, sess_after;
  END IF;

  RAISE NOTICE 'merged % duplicate sessions (% -> %), all % page views preserved',
    sess_before - sess_after, sess_before, sess_after, pv_after;
END $$;
