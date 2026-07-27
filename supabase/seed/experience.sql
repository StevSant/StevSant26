-- =============================================
-- Seed: experience
-- =============================================

INSERT INTO experience (
  code,
  company,
  start_date,
  end_date,
  is_archived,
  is_pinned,
  position,
  company_image_url
)
VALUES (
  'patrimore_ai_backend',
  'Patrimore',
  '2026-06-01',
  NULL,
  false,
  true,
  1,
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeVOb49_J0z0q8rBw4hm_EdB5gsnqNQ1OdQ&s'
),
(
  'patrimore',
  'Patrimore',
  '2026-03-01',
  '2026-05-29',
  false,
  true,
  2,
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeVOb49_J0z0q8rBw4hm_EdB5gsnqNQ1OdQ&s'
),
(
  'club_ia_uleam',
  'Club IA ULEAM',
  '2025-02-01',
  NULL,
  false,
  true,
  3,
  'https://media.licdn.com/dms/image/v2/D4E0BAQFQbfP6wYLPfQ/company-logo_200_200/B4EZpwVGiAKoAM-/0/1762821172224?e=1772064000&v=beta&t=os0g6Gz9W6DJMl_eV9OvaCuOS9lWRiBi5Tp3o6MsGHE'
),
(
  'personal_projects',
  'Personal Projects',
  '2023-09-15',
  NULL,
  false,
  true,
  4,
  NULL
)
ON CONFLICT (code) DO NOTHING;


INSERT INTO experience_translation (
  experience_id,
  language_id,
  role,
  description
)
VALUES

-- ======================
-- Patrimore — AI Backend Engineer
-- ======================
(
  (SELECT id FROM experience WHERE code = 'patrimore_ai_backend'),
  (SELECT id FROM language WHERE code = 'es'),
  'AI Backend Engineer',
  'Ingeniero de backend enfocado en IA: diseño y construcción de servicios en FastAPI y Python asíncrono sobre PostgreSQL, con RAG en pgvector, caché y rate limiting distribuido en Redis, y agentes conversacionales con LangGraph y los SDKs de Anthropic (Claude, prompt caching, Batch API y Model Context Protocol). Escalamiento horizontal en AWS —ECS, EC2, S3 y Amazon Connect con CDK— junto a streaming SSE multi-worker, tareas asíncronas con Celery, autenticación con RBAC y observabilidad con OpenTelemetry, Prometheus y Grafana. También desarrollo interfaces internas en React y TypeScript e integraciones con Zoho CRM, Vitally y Plain.'
),
(
  (SELECT id FROM experience WHERE code = 'patrimore_ai_backend'),
  (SELECT id FROM language WHERE code = 'en'),
  'AI Backend Engineer',
  'AI-focused backend engineer: design and implementation of FastAPI and async Python services on PostgreSQL, with pgvector-based RAG, distributed caching and rate limiting on Redis, and conversational agents built with LangGraph and the Anthropic SDKs (Claude, prompt caching, Batch API, and Model Context Protocol). Horizontal scaling on AWS — ECS, EC2, S3, and Amazon Connect via CDK — along with multi-worker SSE streaming, async task processing with Celery, authentication with RBAC, and observability using OpenTelemetry, Prometheus, and Grafana. I also build internal React and TypeScript interfaces and integrations with Zoho CRM, Vitally, and Plain.'
),

-- ======================
-- Patrimore — AI Agent Developer Intern
-- ======================
(
  (SELECT id FROM experience WHERE code = 'patrimore'),
  (SELECT id FROM language WHERE code = 'es'),
  'AI Agent Developer Intern',
  'Desarrollador de agentes autónomos asistidos por IA utilizando LangGraph, FastAPI y los SDKs de Anthropic (incluyendo Model Context Protocol, MCP). Integración de servicios con AWS mediante boto y aioboto. Implementación de herramientas de observabilidad del sistema utilizando OpenTelemetry, Prometheus y Grafana.'
),
(
  (SELECT id FROM experience WHERE code = 'patrimore'),
  (SELECT id FROM language WHERE code = 'en'),
  'AI Agent Developer Intern',
  'Developer of autonomous AI agents using LangGraph, FastAPI, and Anthropic SDKs (including Model Context Protocol, MCP). AWS service integration using boto and aioboto. Implementation of system observability tools with OpenTelemetry, Prometheus, and Grafana.'
),

-- ======================
-- Club IA ULEAM
-- ======================
(
  (SELECT id FROM experience WHERE code = 'club_ia_uleam'),
  (SELECT id FROM language WHERE code = 'es'),
  'Content Manager',
  'Responsable de la creación y gestión de contenidos del Club IA ULEAM. Planifico y preparo talleres, apoyo en la definición de temáticas para eventos y colaboro en la organización de actividades enfocadas en inteligencia artificial, desarrollo de software y tecnologías emergentes.'
),
(
  (SELECT id FROM experience WHERE code = 'club_ia_uleam'),
  (SELECT id FROM language WHERE code = 'en'),
  'Content Manager',
  'Responsible for content creation and management at Club IA ULEAM. I design and prepare workshops, contribute to defining event topics, and support the organization of activities focused on artificial intelligence, software development, and emerging technologies.'
),

-- ======================
-- Personal Projects
-- ======================
(
  (SELECT id FROM experience WHERE code = 'personal_projects'),
  (SELECT id FROM language WHERE code = 'es'),
  'Full Stack & Backend Developer',
  'Desarrollo continuo de proyectos personales enfocados en backend y full stack desde septiembre de 2023. Diseño y construcción de APIs REST, autenticación, lógica de negocio, bases de datos relacionales y no relacionales, así como interfaces frontend. Uso de tecnologías modernas como Django, FastAPI, NestJS, Angular, PostgreSQL, Supabase, Docker y herramientas asistidas por IA para acelerar el desarrollo y mejorar la calidad del código.'
),
(
  (SELECT id FROM experience WHERE code = 'personal_projects'),
  (SELECT id FROM language WHERE code = 'en'),
  'Full Stack & Backend Developer',
  'Ongoing development of personal projects focused on backend and full stack development since September 2023. Design and implementation of REST APIs, authentication systems, business logic, relational and non-relational databases, and frontend interfaces. Working with modern technologies such as Django, FastAPI, NestJS, Angular, PostgreSQL, Supabase, Docker, and AI-assisted tools to improve development speed and code quality.'
);
