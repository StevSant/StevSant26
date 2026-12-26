-- ============================================================
-- Midas - Project & Translations
-- ============================================================
BEGIN;

INSERT INTO project (code, url, created_at, is_archived, is_pinned, position)
VALUES ('midas', 'https://github.com/StevSant/taws-backend', '2026-07-11', false, true, 4)
ON CONFLICT (code) DO NOTHING;

INSERT INTO project_translation (project_id, language_id, title, description)
VALUES
  ((SELECT id FROM project WHERE code = 'midas'), (SELECT id FROM language WHERE code = 'es'),
   'Midas - Analista de mercado con IA',
   'Asistente multiagente que explica los mercados financieros con precios, noticias y datos macro reales, citando las fuentes. Un supervisor en LangGraph envía cada pregunta a uno o más de seis agentes especialistas, los ejecuta en paralelo y une su trabajo en una sola respuesta, transmitida en vivo. También dibuja gráficos, simula escenarios, responde por voz y envía alertas a Telegram. Creado por un equipo de cinco para un hackathon de 2026.'),
  ((SELECT id FROM project WHERE code = 'midas'), (SELECT id FROM language WHERE code = 'en'),
   'Midas - AI Market Analyst',
   'Multi-agent assistant that explains financial markets using real prices, news and macro data, with the sources cited. A LangGraph supervisor sends each question to one or more of six specialist agents, runs them in parallel and merges their work into one answer, streamed live. It also draws charts, simulates scenarios, answers by voice and sends alerts to Telegram. Built by a team of five for a 2026 hackathon.')
ON CONFLICT (project_id, language_id) DO NOTHING;

COMMIT;
