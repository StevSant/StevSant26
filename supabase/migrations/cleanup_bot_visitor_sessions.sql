-- =============================================
-- Migration: Remove bot and Azure datacenter analytics sessions
-- =============================================
-- Deletes historical crawler traffic that was recorded before datacenter
-- organization filtering was added to the frontend tracker. Related page views
-- and CV downloads are removed by their ON DELETE CASCADE foreign keys.

DELETE FROM public.visitor_session
WHERE organization = 'Microsoft Corporation'
   OR user_agent ~* 'bot|crawler|spider|headlesschrome|google-read-aloud|compatible;'
   OR (
     city IN ('Des Moines', 'Boydton')
     AND country = 'United States'
     AND total_page_views <= 1
     AND last_seen_at - started_at < INTERVAL '15 seconds'
   );
