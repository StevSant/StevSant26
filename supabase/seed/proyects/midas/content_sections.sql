-- ============================================================
-- Midas - Content Sections & Translations
-- ============================================================
BEGIN;

INSERT INTO content_section (entity_type, entity_id, section_key, icon, position, is_archived, is_pinned)
VALUES
  ('project', (SELECT id FROM project WHERE code = 'midas'), 'overview', 'info', 1, false, true),
  ('project', (SELECT id FROM project WHERE code = 'midas'), 'architecture', 'account_tree', 2, false, true),
  ('project', (SELECT id FROM project WHERE code = 'midas'), 'my_role', 'person', 3, false, false)
ON CONFLICT DO NOTHING;

INSERT INTO content_section_translation (content_section_id, language_id, title, body)
VALUES
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'midas') AND section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'es'), 'Descripción General',
   E'**Midas** convierte noticias y datos de mercado en explicaciones que una persona puede verificar. Preguntas por chat o por voz y responde con las cifras, los riesgos y enlaces a sus fuentes.\n\nEs solo informativo: nunca ejecuta operaciones.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'midas') AND section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'en'), 'Overview',
   E'**Midas** turns market news and data into explanations a person can check. You ask a question in chat or by voice, and it answers with the figures, the risks and links to its sources.\n\nIt is informational only: it never executes trades.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'midas') AND section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'es'), 'Arquitectura',
   E'• **Agentes:** un supervisor propio en LangGraph elige de uno a tres especialistas por pregunta (analista, quant, asesor, consecuencias, macro, sentimiento). Trabajan en paralelo y un sintetizador escribe la respuesta final.\n• **Backend:** FastAPI con arquitectura hexagonal, con los proveedores de modelos y datos detrás de puertos.\n• **Datos:** Supabase Postgres con pgvector, más fuentes de mercado, noticias y macro. La memoria de la conversación se guarda en Postgres.\n• **Respuesta en vivo:** el chat se transmite por Server-Sent Events; la voz usa OpenAI Realtime sobre WebRTC.\n• **Frontend:** Angular 21 con signals.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'midas') AND section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'en'), 'Architecture',
   E'• **Agents:** a custom LangGraph supervisor picks one to three specialists per question (analyst, quant, advisor, consequence, macro, sentiment). They run in parallel and a synthesizer writes the final answer.\n• **Backend:** FastAPI with hexagonal architecture, so model and data providers sit behind ports.\n• **Data:** Supabase Postgres with pgvector, plus market, news and macro sources. Conversation memory is stored in Postgres.\n• **Live output:** chat streams over Server-Sent Events; voice uses OpenAI Realtime over WebRTC.\n• **Frontend:** Angular 21 with signals.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'midas') AND section_key = 'my_role'),
   (SELECT id FROM language WHERE code = 'es'), 'Mi Rol',
   'Trabajé en los agentes de IA y coordiné el proyecto en un equipo de cinco personas.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'midas') AND section_key = 'my_role'),
   (SELECT id FROM language WHERE code = 'en'), 'My Role',
   'I worked on the AI agents and coordinated the project in a team of five.')
ON CONFLICT DO NOTHING;

COMMIT;
