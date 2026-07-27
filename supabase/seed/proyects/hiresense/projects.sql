-- ============================================================
-- HireSense - Project & Translations
-- Self-hosted AI job-hunting platform (FastAPI + Angular + pgvector).
-- Single repo, so a single project row (no backend/frontend children).
-- demo_url stays NULL: the public Vercel demo is currently down (404).
-- ============================================================
BEGIN;

INSERT INTO project (code, url, demo_url, created_at, parent_project_id, source_id, source_type, is_archived, is_pinned, position)
VALUES
  ('hiresense', 'https://github.com/StevSant/HireSense', NULL, '2026-03-31', NULL, NULL, NULL, false, true, 0)
ON CONFLICT (code) DO NOTHING;

INSERT INTO project_translation (project_id, language_id, title, description)
VALUES
  ((SELECT id FROM project WHERE code = 'hiresense'),
   (SELECT id FROM language WHERE code = 'es'),
   'HireSense',
   'Plataforma self-hosted de búsqueda de empleo con IA que convierte el ruido de los portales en una lista corta priorizada. '
   || 'Ingiere ofertas desde 18 fuentes públicas y 7 plataformas ATS (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee), '
   || 'las deduplica por identidad estable y las ordena contra tu perfil combinando búsqueda semántica con pgvector sobre todo el corpus, '
   || 'solapamiento de habilidades y scoring por LLM en cascada de costo. '
   || 'Desde ahí gestiona el pipeline completo: seguimiento de postulaciones, generación de CV y cartas de presentación adaptadas por oferta, '
   || 'preparación de entrevistas, contacto con reclutadores y analítica de mercado (banda salarial, empresas y roles de mejor encaje). '
   || 'Backend FastAPI con arquitectura hexagonal en 22 contextos acotados, frontend Angular 22 con signals, PostgreSQL 16 + pgvector y observabilidad OpenTelemetry hacia Grafana.'),
  ((SELECT id FROM project WHERE code = 'hiresense'),
   (SELECT id FROM language WHERE code = 'en'),
   'HireSense',
   'Self-hosted AI job-hunting platform that turns the job-board firehose into a ranked shortlist. '
   || 'It ingests postings from 18 public sources and 7 ATS platforms (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee), '
   || 'deduplicates them by stable identity, and ranks them against your profile by blending pgvector semantic search across the whole corpus, '
   || 'skill overlap, and cost-tiered LLM scoring. '
   || 'From there it runs the entire pipeline: application tracking, per-posting tailored CVs and cover letters, '
   || 'interview prep, recruiter outreach, and market analytics (pay band, best-fit companies and roles). '
   || 'FastAPI backend with hexagonal architecture across 22 bounded contexts, Angular 22 signals frontend, PostgreSQL 16 + pgvector, and OpenTelemetry observability into Grafana.')
ON CONFLICT (project_id, language_id) DO NOTHING;

COMMIT;
