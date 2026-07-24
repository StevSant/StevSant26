-- =========================
-- Supabase function: upsert_element_engagement
-- SECURITY DEFINER write RPC for anonymous portfolio interest tracking.
-- Accumulates hover_ms / visible_ms / click_count deltas per element per session.
-- =========================
CREATE OR REPLACE FUNCTION public.upsert_element_engagement(
  p_session_id uuid,
  p_page_path text,
  p_element_type text,
  p_element_key text,
  p_element_label text DEFAULT NULL,
  p_hover_ms int DEFAULT 0,
  p_visible_ms int DEFAULT 0,
  p_click_count int DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_session_id IS NULL
     OR p_page_path IS NULL OR btrim(p_page_path) = ''
     OR p_element_type IS NULL OR btrim(p_element_type) = ''
     OR p_element_key IS NULL OR btrim(p_element_key) = '' THEN
    RETURN;
  END IF;

  IF p_element_type NOT IN ('project', 'skill', 'experience', 'education', 'cta') THEN
    RETURN;
  END IF;

  INSERT INTO public.element_engagement (
    session_id,
    page_path,
    element_type,
    element_key,
    element_label,
    hover_ms,
    visible_ms,
    click_count,
    last_engaged_at
  )
  VALUES (
    p_session_id,
    p_page_path,
    p_element_type,
    p_element_key,
    p_element_label,
    GREATEST(COALESCE(p_hover_ms, 0), 0),
    GREATEST(COALESCE(p_visible_ms, 0), 0),
    GREATEST(COALESCE(p_click_count, 0), 0),
    NOW()
  )
  ON CONFLICT (session_id, page_path, element_type, element_key)
  DO UPDATE SET
    element_label = COALESCE(EXCLUDED.element_label, element_engagement.element_label),
    hover_ms = element_engagement.hover_ms + EXCLUDED.hover_ms,
    visible_ms = element_engagement.visible_ms + EXCLUDED.visible_ms,
    click_count = element_engagement.click_count + EXCLUDED.click_count,
    last_engaged_at = NOW();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.upsert_element_engagement(uuid, text, text, text, text, int, int, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_element_engagement(uuid, text, text, text, text, int, int, int) TO anon, authenticated;
