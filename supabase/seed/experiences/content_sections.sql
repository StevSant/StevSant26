-- ============================================================
-- Experiences - Content Sections & Translations
-- All icons: Material Symbols lowercase, from SECTION_KEY_OPTIONS.
-- Internal product names are intentionally omitted; the systems are
-- described by what they do.
-- ============================================================
BEGIN;

INSERT INTO content_section (entity_type, entity_id, section_key, icon, position, is_archived, is_pinned)
VALUES
  ('experience', (SELECT id FROM experience WHERE code = 'patrimore_ai_backend'), 'overview',     'info',         1, false, true),
  ('experience', (SELECT id FROM experience WHERE code = 'patrimore_ai_backend'), 'architecture', 'account_tree', 2, false, true),
  ('experience', (SELECT id FROM experience WHERE code = 'patrimore_ai_backend'), 'impact',       'bar_chart',    3, false, true),
  ('experience', (SELECT id FROM experience WHERE code = 'patrimore_ai_backend'), 'challenges',   'warning',      4, false, false),
  ('experience', (SELECT id FROM experience WHERE code = 'patrimore'), 'overview',        'info',          1, false, true),
  ('experience', (SELECT id FROM experience WHERE code = 'patrimore'), 'results',         'check_circle',  2, false, true),
  ('experience', (SELECT id FROM experience WHERE code = 'patrimore'), 'lessons_learned', 'school',        3, false, false)
ON CONFLICT DO NOTHING;

INSERT INTO content_section_translation (content_section_id, language_id, title, body)
VALUES
  -- ═══════════ AI Backend Engineer — overview ═══════════
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'es'), 'Qué Hago',
   E'Construyo y opero los servicios de backend detrás de los sistemas con IA de Patrimore: un asistente financiero conversacional con recuperación semántica, un motor de análisis de transcripciones de reuniones, un agente de soporte al cliente y un clasificador de transacciones.\n\nMi trabajo no termina cuando el endpoint responde en local. Incluye el modelado de datos, la integración con proveedores de LLM, el despliegue en AWS y la parte menos visible: rendimiento, límites de uso, autenticación, costos y observabilidad.'),
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'en'), 'What I Do',
   E'I build and run the backend services behind Patrimore''s AI systems: a conversational financial assistant with semantic retrieval, a meeting-transcript analysis engine, a customer-support agent, and a transaction classifier.\n\nThe work does not end when the endpoint returns locally. It covers data modelling, LLM provider integration, deployment on AWS, and the less visible half: performance, usage limits, authentication, cost, and observability.'),

  -- ═══════════ AI Backend Engineer — architecture ═══════════
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'es'), 'Cómo Están Construidos',
   E'• **Servicios:** FastAPI con Python asíncrono, SQLAlchemy y SQLModel, migraciones con Alembic sobre PostgreSQL.\n• **Recuperación:** pgvector con índices HNSW y similitud coseno, más caché de embeddings de consulta en Redis.\n• **Agentes:** LangGraph y los SDKs de Anthropic, con checkpointing persistente y respuestas en streaming por SSE.\n• **Redis como capa transversal:** caché de lectura con *stale-on-error*, rate limiting distribuido y locks entre workers.\n• **Fuera del request:** Celery para tareas asíncronas y trabajos programados; el I/O bloqueante sale del event loop a un threadpool.\n• **Infraestructura:** ECS y EC2 con Docker, S3, y telefonía sobre Amazon Connect definida como código en CDK.\n• **Observabilidad:** OpenTelemetry, Prometheus y Grafana, con logging estructurado y correlación por request.\n• **Límites de capa:** `api → dominio ← infraestructura`, para poder cambiar de proveedor sin tocar la lógica de negocio.'),
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'en'), 'How They Are Built',
   E'• **Services:** FastAPI with async Python, SQLAlchemy and SQLModel, Alembic migrations over PostgreSQL.\n• **Retrieval:** pgvector with HNSW indexes and cosine similarity, plus a query-embedding cache in Redis.\n• **Agents:** LangGraph and the Anthropic SDKs, with persistent checkpointing and streamed responses over SSE.\n• **Redis as a cross-cutting layer:** read caching with *stale-on-error*, distributed rate limiting, and cross-worker locks.\n• **Off the request path:** Celery for async tasks and scheduled jobs; blocking I/O moved off the event loop into a threadpool.\n• **Infrastructure:** ECS and EC2 with Docker, S3, and Amazon Connect telephony defined as code in CDK.\n• **Observability:** OpenTelemetry, Prometheus, and Grafana, with structured logging and per-request correlation.\n• **Layer boundaries:** `api → domain ← infrastructure`, so a provider can be swapped without touching business logic.'),

  -- ═══════════ AI Backend Engineer — impact ═══════════
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'impact'),
   (SELECT id FROM language WHERE code = 'es'), 'En Qué He Movido la Aguja',
   E'• **Escalamiento horizontal.** De una sola instancia a varias réplicas, con un rig de validación multi-réplica que corría antes del cutover en vez de descubrir los problemas en producción.\n• **Streaming que sobrevive al despliegue.** SSE multi-worker con locks distribuidos: un cliente puede reanudar el stream desde otra réplica, y `SIGTERM` cierra la conexión de forma limpia en vez de dejarla colgada.\n• **Costo de LLM medido de verdad.** Contabilidad por tokens con *prompt caching* y Batch API en los trabajos por lotes, para que el gasto sea un número y no una sorpresa mensual.\n• **Endurecimiento de seguridad.** Rate limiting obligatorio en producción, scopes explícitos en cada endpoint accesible por API key, y revocación de sesión al dar de baja a un usuario.\n• **Deuda técnica retirada.** Eliminación de módulos huérfanos y división de archivos que mezclaban responsabilidades: miles de líneas menos que ya no hay que mantener ni leer.\n• **Rendimiento de datos.** Consultas y sincronizaciones optimizadas para quitar N+1 y sacar el I/O bloqueante de los handlers asíncronos.'),
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'impact'),
   (SELECT id FROM language WHERE code = 'en'), 'Where I Moved the Needle',
   E'• **Horizontal scaling.** From a single instance to several replicas, with a multi-replica validation rig that ran before the cutover instead of finding the problems in production.\n• **Streaming that survives a deploy.** Multi-worker SSE with distributed locks: a client can resume its stream from another replica, and `SIGTERM` closes the connection cleanly instead of leaving it hanging.\n• **LLM cost actually measured.** Token accounting with *prompt caching* and the Batch API for batch jobs, so spend is a number rather than a monthly surprise.\n• **Security hardening.** Rate limiting enforced in production, explicit scopes on every API-key-accessible endpoint, and session revocation when a user is offboarded.\n• **Technical debt retired.** Orphan modules deleted and files that mixed concerns split apart: thousands of lines that no longer have to be maintained or read.\n• **Data performance.** Queries and sync paths optimised to remove N+1 patterns and pull blocking I/O out of async handlers.'),

  -- ═══════════ AI Backend Engineer — challenges ═══════════
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'challenges'),
   (SELECT id FROM language WHERE code = 'es'), 'Lo Que Me Ha Costado',
   E'• **El estado compartido es lo primero que se rompe al escalar.** Locks en memoria, contadores por proceso y cachés locales funcionan perfecto con un worker y mienten con cuatro. Identidad de sesión, límites y locks tuvieron que mudarse a Redis.\n• **Una conexión abierta no sobrevive un rollout por sí sola.** Hay que cerrarla explícitamente desde el servidor y darle al cliente una forma de reconectar; si no, el usuario ve un stream que se queda mudo.\n• **En un sistema con LLM, la factura es una decisión de diseño.** Qué modelo, qué se cachea y qué se manda por lotes pesa más que cualquier micro-optimización de código.\n• **Fallar al arrancar es mejor que fallar en la primera petición.** Si falta una dependencia crítica en producción, el servicio no debería levantarse fingiendo que está sano.'),
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') AND cs.section_key = 'challenges'),
   (SELECT id FROM language WHERE code = 'en'), 'What Cost Me the Most',
   E'• **Shared state is the first thing to break when you scale.** In-memory locks, per-process counters, and local caches work perfectly with one worker and lie with four. Session identity, limits, and locks all had to move to Redis.\n• **An open connection does not survive a rollout on its own.** The server has to close it explicitly and the client needs a way back in; otherwise the reader just watches a stream go silent.\n• **In an LLM system, the bill is a design decision.** Which model, what gets cached, and what goes through batch weigh more than any micro-optimisation in the code.\n• **Failing at startup beats failing on the first request.** If a critical dependency is missing in production, the service should not come up pretending to be healthy.'),

  -- ═══════════ Intern — overview ═══════════
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore') AND cs.section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'es'), 'La Práctica',
   E'Tres meses construyendo agentes autónomos con LangGraph, FastAPI y los SDKs de Anthropic, incluyendo Model Context Protocol para exponerles herramientas.\n\nEntré a un proyecto de IA que ya estaba en marcha y salí con código propio en él: integraciones con servicios de AWS mediante `boto3` y `aioboto3`, y la instrumentación de observabilidad del sistema con OpenTelemetry, Prometheus y Grafana.'),
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore') AND cs.section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'en'), 'The Internship',
   E'Three months building autonomous agents with LangGraph, FastAPI, and the Anthropic SDKs, including Model Context Protocol to expose tools to them.\n\nI joined an AI project that was already running and left my own code in it: AWS service integrations through `boto3` and `aioboto3`, and the system''s observability instrumentation with OpenTelemetry, Prometheus, and Grafana.'),

  -- ═══════════ Intern — results ═══════════
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore') AND cs.section_key = 'results'),
   (SELECT id FROM language WHERE code = 'es'), 'Lo Que Entregué',
   E'• Agentes con **LangGraph** en servicios FastAPI, con herramientas expuestas vía **MCP** en lugar de prompts monolíticos.\n• Integración con servicios de **AWS** usando `boto3` y `aioboto3` sin bloquear el event loop.\n• **Observabilidad** del sistema: trazas con OpenTelemetry, métricas en Prometheus y dashboards en Grafana.\n• Herramientas de operación por **CLI** para tareas administrativas que no tenían por qué ser endpoints HTTP.\n• La práctica terminó con una oferta para quedarme en el equipo como AI Backend Engineer.'),
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore') AND cs.section_key = 'results'),
   (SELECT id FROM language WHERE code = 'en'), 'What I Shipped',
   E'• **LangGraph** agents inside FastAPI services, with tools exposed over **MCP** instead of monolithic prompts.\n• **AWS** service integration through `boto3` and `aioboto3` without blocking the event loop.\n• System **observability**: OpenTelemetry traces, Prometheus metrics, and Grafana dashboards.\n• **CLI** operational tooling for admin tasks that had no business being HTTP endpoints.\n• The internship ended with an offer to stay on the team as an AI Backend Engineer.'),

  -- ═══════════ Intern — lessons learned ═══════════
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore') AND cs.section_key = 'lessons_learned'),
   (SELECT id FROM language WHERE code = 'es'), 'Lo Que Aprendí',
   E'• **Un agente que funciona en un script no es un agente en producción.** La diferencia son los timeouts, los reintentos, los límites de uso y saber qué hizo cuando algo sale mal.\n• **Sin observabilidad, un sistema con LLM es una caja negra.** Instrumentarlo dejó de ser una tarea de infraestructura y pasó a ser la única forma de depurarlo.\n• **Las herramientas bien definidas le ganan a los prompts largos.** Con MCP, la capacidad del agente se vuelve algo que se puede leer, probar y versionar.\n• **Leer un código base grande es una habilidad en sí misma**, y se practica antes de escribir la primera línea propia.'),
  ((SELECT cs.id FROM content_section cs WHERE cs.entity_type = 'experience' AND cs.entity_id = (SELECT id FROM experience WHERE code = 'patrimore') AND cs.section_key = 'lessons_learned'),
   (SELECT id FROM language WHERE code = 'en'), 'What I Learned',
   E'• **An agent that works in a script is not an agent in production.** The difference is timeouts, retries, usage limits, and knowing what it did when something goes wrong.\n• **Without observability, an LLM system is a black box.** Instrumenting it stopped being an infrastructure chore and became the only way to debug it.\n• **Well-defined tools beat long prompts.** With MCP, an agent''s capability becomes something you can read, test, and version.\n• **Reading a large codebase is a skill of its own**, and you practise it before writing your first line in it.')
ON CONFLICT DO NOTHING;

COMMIT;
