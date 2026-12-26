-- ============================================================
-- Pulso - Content Sections & Translations
-- ============================================================
BEGIN;

INSERT INTO content_section (entity_type, entity_id, section_key, icon, position, is_archived, is_pinned)
VALUES
  ('project', (SELECT id FROM project WHERE code = 'pulso'), 'overview', 'info', 1, false, true),
  ('project', (SELECT id FROM project WHERE code = 'pulso'), 'architecture', 'account_tree', 2, false, true),
  ('project', (SELECT id FROM project WHERE code = 'pulso'), 'challenges', 'warning', 3, false, false)
ON CONFLICT DO NOTHING;

INSERT INTO content_section_translation (content_section_id, language_id, title, body)
VALUES
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'pulso') AND section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'es'), 'Descripción General',
   E'**Pulso** permite reportar accidentes, inundaciones, incendios y cierres de vías, y ver lo que otras personas han reportado cerca.\n\n1. Toma una foto y la IA redacta el reporte.\n2. Revísalo, edítalo y publícalo.\n3. Aparece en el mapa de todos en tiempo real.\n4. Pregúntale a **Cerca**, la asistente de voz, qué pasa a tu alrededor.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'pulso') AND section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'en'), 'Overview',
   E'**Pulso** lets people report accidents, floods, fires and road closures, and see what others nearby have reported.\n\n1. Take a photo and AI drafts the report.\n2. Review it, edit it and publish.\n3. It appears on everyone''s map in real time.\n4. Ask **Cerca**, the voice assistant, what is happening around you.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'pulso') AND section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'es'), 'Arquitectura',
   E'• **Frontend:** aplicación web instalable en Next.js con un mapa de MapLibre.\n• **Backend:** solo Supabase: Auth, Postgres con PostGIS, Storage, Realtime y Edge Functions.\n• **IA:** Responses API de OpenAI para analizar fotos con salida estructurada, y Realtime API para la voz.\n• **Código:** las reglas de negocio viven en un núcleo sin dependencias, con OpenAI y Supabase conectados mediante adaptadores.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'pulso') AND section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'en'), 'Architecture',
   E'• **Frontend:** Next.js installable web app with a MapLibre map.\n• **Backend:** Supabase only: Auth, Postgres with PostGIS, Storage, Realtime and Edge Functions.\n• **AI:** OpenAI Responses API for photo analysis with structured output, and the Realtime API for voice.\n• **Code:** business rules live in a dependency-free core, with OpenAI and Supabase connected through adapters.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'pulso') AND section_key = 'challenges'),
   (SELECT id FROM language WHERE code = 'es'), 'Retos',
   E'• **Reportes confiables:** cada cuenta se vincula a una cédula validada, y solo se guarda su hash.\n• **Respuestas con datos:** la asistente de voz llama a herramientas que consultan los incidentes reales en lugar de adivinar.\n• **Claves protegidas:** el navegador solo recibe una credencial de corta duración para las sesiones de voz.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'pulso') AND section_key = 'challenges'),
   (SELECT id FROM language WHERE code = 'en'), 'Challenges',
   E'• **Trustworthy reports:** accounts are tied to a validated national ID, and only its hash is stored.\n• **Answers from data:** the voice assistant calls tools that query the real incidents instead of guessing.\n• **Protected keys:** the browser only receives a short-lived credential for voice sessions.')
ON CONFLICT DO NOTHING;

COMMIT;
