-- ============================================================
-- Pulso - Project & Translations
-- ============================================================
BEGIN;

INSERT INTO project (code, url, created_at, is_archived, is_pinned, position)
VALUES ('pulso', 'https://github.com/StevSant/buildathon_openai', '2026-07-21', false, true, 5)
ON CONFLICT (code) DO NOTHING;

INSERT INTO project_translation (project_id, language_id, title, description)
VALUES
  ((SELECT id FROM project WHERE code = 'pulso'), (SELECT id FROM language WHERE code = 'es'),
   'Pulso - Seguridad ciudadana',
   'Aplicación web móvil para reportar incidentes urbanos en Ecuador. Basta una foto: la visión de OpenAI propone la categoría, la severidad y la descripción, y la persona confirma antes de publicar. Los reportes aparecen en un mapa en vivo, y una asistente de voz llamada Cerca responde qué está pasando alrededor con los datos reales. Creado por un equipo pequeño para el OpenAI Buildathon.'),
  ((SELECT id FROM project WHERE code = 'pulso'), (SELECT id FROM language WHERE code = 'en'),
   'Pulso - Civic Safety App',
   'Mobile web app for reporting city incidents in Ecuador. A photo is enough: OpenAI vision drafts the category, severity and description, and the person confirms before publishing. Reports appear on a live map, and a voice assistant called Cerca answers what is happening nearby using the real incident data. Built by a small team for the OpenAI Buildathon.')
ON CONFLICT (project_id, language_id) DO NOTHING;

COMMIT;
