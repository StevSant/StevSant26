-- Preserve campaign metadata so visits from separate job posts, groups, or
-- social posts can be compared instead of being merged into one referrer.

ALTER TABLE visitor_session ADD COLUMN IF NOT EXISTS utm_source TEXT;
ALTER TABLE visitor_session ADD COLUMN IF NOT EXISTS utm_medium TEXT;
ALTER TABLE visitor_session ADD COLUMN IF NOT EXISTS utm_campaign TEXT;
ALTER TABLE visitor_session ADD COLUMN IF NOT EXISTS utm_content TEXT;
ALTER TABLE visitor_session ADD COLUMN IF NOT EXISTS landing_path TEXT;

CREATE INDEX IF NOT EXISTS idx_visitor_session_utm_campaign
  ON visitor_session(utm_campaign)
  WHERE utm_campaign IS NOT NULL;
