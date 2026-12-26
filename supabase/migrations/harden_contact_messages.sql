-- Reject characters that have a meaning in mailto links, close a race in the hourly limit and
-- keep storing messages when many arrive (only the emails stop).
ALTER TABLE contact_message DROP CONSTRAINT contact_message_sender_email_check;
ALTER TABLE contact_message ADD CONSTRAINT contact_message_sender_email_check CHECK (
  char_length(sender_email) <= 254
  AND sender_email ~ '^[^@\s?&%=,;:<>"]+@[^@\s?&%=,;:<>"]+\.[^@\s?&%=,;:<>"]+$'
);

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
