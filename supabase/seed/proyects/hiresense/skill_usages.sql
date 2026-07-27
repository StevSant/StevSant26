-- ============================================================
-- HireSense - Skill Usages & Translations
-- Only skill codes that already exist in skill.sql are referenced.
-- ============================================================
BEGIN;

INSERT INTO skill_usages (skill_id, source_id, source_type, level, started_at, is_archived, is_pinned, position)
VALUES
  ((SELECT id FROM skill WHERE code = 'python'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 5, '2026-03-31', false, true, 1),
  ((SELECT id FROM skill WHERE code = 'fastapi'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 5, '2026-03-31', false, true, 2),
  ((SELECT id FROM skill WHERE code = 'angular'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 5, '2026-03-31', false, true, 3),
  ((SELECT id FROM skill WHERE code = 'typescript'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 5, '2026-03-31', false, false, 4),
  ((SELECT id FROM skill WHERE code = 'postgresql'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 4, '2026-03-31', false, true, 5),
  ((SELECT id FROM skill WHERE code = 'langchain'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 4, '2026-03-31', false, true, 6),
  ((SELECT id FROM skill WHERE code = 'clean_architecture'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 5, '2026-03-31', false, true, 7),
  ((SELECT id FROM skill WHERE code = 'ddd'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 4, '2026-03-31', false, false, 8),
  ((SELECT id FROM skill WHERE code = 'docker'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 4, '2026-03-31', false, false, 9),
  ((SELECT id FROM skill WHERE code = 'pydantic'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 4, '2026-03-31', false, false, 10),
  ((SELECT id FROM skill WHERE code = 'rest_api'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 5, '2026-03-31', false, false, 11),
  ((SELECT id FROM skill WHERE code = 'web_scraping'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 4, '2026-03-31', false, false, 12),
  ((SELECT id FROM skill WHERE code = 'pytest'),
   (SELECT id FROM project WHERE code = 'hiresense'), 'project', 4, '2026-03-31', false, false, 13)
ON CONFLICT DO NOTHING;

INSERT INTO skill_usages_translation (skill_usages_id, language_id, notes)
VALUES
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'python' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Python 3.12 en todo el backend: ingesta, matching, generación de documentos y planificador.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'python' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Python 3.12 across the whole backend: ingestion, matching, document generation, and scheduler.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'fastapi' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'API asíncrona por contexto acotado, con inyección de dependencias y OpenAPI generado.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'fastapi' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Async API per bounded context, with dependency injection and generated OpenAPI.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'angular' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Angular 22 con componentes standalone y signals; rutas lazy por módulo de producto.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'angular' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Angular 22 with standalone components and signals; lazy routes per product module.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'typescript' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'TypeScript estricto en el frontend, con modelos alineados al contrato de la API.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'typescript' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Strict TypeScript on the frontend, with models aligned to the API contract.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'postgresql' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'PostgreSQL 16 con pgvector para búsqueda ANN sobre todo el corpus de ofertas.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'postgresql' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'PostgreSQL 16 with pgvector for ANN search across the entire posting corpus.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'langchain' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Abstracción de proveedor LLM (Anthropic, OpenAI, Groq, Ollama) y grafos con LangGraph.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'langchain' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'LLM provider abstraction (Anthropic, OpenAI, Groq, Ollama) and LangGraph graphs.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'clean_architecture' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Arquitectura hexagonal: el dominio no importa frameworks y depende solo de puertos Protocol.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'clean_architecture' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Hexagonal architecture: the domain imports no frameworks and depends only on Protocol ports.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'ddd' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), '22 contextos acotados (ingesta, matching, postulaciones, entrevistas, analítica…) con límites explícitos.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'ddd' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), '22 bounded contexts (ingestion, matching, applications, interview, analytics…) with explicit boundaries.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'docker' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Compose levanta base de datos, API, frontend y el stack de observabilidad con un comando.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'docker' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Compose brings up database, API, frontend, and the observability stack in one command.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'pydantic' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Pydantic v2 para los modelos de dominio y pydantic-settings para configuración validada al arranque.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'pydantic' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Pydantic v2 for domain models and pydantic-settings for config validated at startup.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'rest_api' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'API REST versionada consumida por el frontend y por el userscript Apply Assist.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'rest_api' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Versioned REST API consumed by the frontend and by the Apply Assist userscript.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'web_scraping' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Adaptadores de ingesta con httpx, feedparser y BeautifulSoup, más un registro YAML de portales de empresa.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'web_scraping' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Ingestion adapters with httpx, feedparser, and BeautifulSoup, plus a YAML registry of company portals.'),

  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'pytest' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'es'), 'Suite de pruebas que corre sin base de datos, con una suite pgvector opcional marcada aparte.'),
  ((SELECT su.id FROM skill_usages su JOIN skill s ON s.id = su.skill_id
    WHERE s.code = 'pytest' AND su.source_id = (SELECT id FROM project WHERE code = 'hiresense') AND su.source_type = 'project'),
   (SELECT id FROM language WHERE code = 'en'), 'Test suite that runs DB-free, with an optional pgvector suite behind its own marker.')
ON CONFLICT DO NOTHING;

COMMIT;
