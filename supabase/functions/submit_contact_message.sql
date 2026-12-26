-- =========================
-- Supabase function: submit_contact_message
-- SECURITY DEFINER write RPC for the public contact form. The table's CHECK constraints
-- validate the content. Limits: 3 messages an hour per address and 100 an hour in total.
-- The send-analytics-alert edge function applies its own, lower limit on emails.
-- p_website is a hidden field that only bots fill in; those messages are dropped silently.
-- =========================
CREATE OR REPLACE FUNCTION public.submit_contact_message(
  p_name text,
  p_email text,
  p_message text,
  p_website text DEFAULT ''
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_email text := lower(btrim(p_email));
  v_total int;
  v_from_sender int;
BEGIN
  IF COALESCE(p_website, '') <> '' THEN
    RETURN;
  END IF;

  -- One submission at a time, so simultaneous requests cannot all pass the count below.
  PERFORM pg_advisory_xact_lock(hashtext('submit_contact_message'));

  SELECT COUNT(*), COUNT(*) FILTER (WHERE sender_email = v_email)
  INTO v_total, v_from_sender
  FROM public.contact_message
  WHERE created_at > NOW() - INTERVAL '1 hour';

  IF v_total >= 100 OR v_from_sender >= 3 THEN
    RAISE EXCEPTION 'contact_rate_limited';
  END IF;

  INSERT INTO public.contact_message (sender_name, sender_email, message)
  VALUES (btrim(p_name), v_email, btrim(p_message));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_contact_message(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_contact_message(text, text, text, text) TO anon, authenticated;
