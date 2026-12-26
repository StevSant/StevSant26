-- =============================================
-- RLS for contact_message
-- =============================================
-- There is no INSERT policy on purpose: visitors write through the SECURITY DEFINER
-- function submit_contact_message(), which validates and rate limits.
ALTER TABLE contact_message ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON contact_message FROM anon;

CREATE POLICY "Admin read contact_message"
ON contact_message
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "Admin delete contact_message"
ON contact_message
FOR DELETE
TO authenticated
USING ((SELECT auth.uid()) IS NOT NULL);
