-- ============================================================
-- Experiences - Skill Usages
-- Levels rise between the two Patrimore roles on purpose: the
-- internship is where each skill started, the current role is where
-- it is used in production.
-- ============================================================
BEGIN;

-- ─── Patrimore — AI Backend Engineer ────────────────────────
INSERT INTO skill_usages (skill_id, source_id, source_type, level, started_at, ended_at, is_archived, is_pinned, position)
SELECT s.id, e.id, 'experience', v.level, '2026-06-01'::date, NULL, false, v.pinned, v.pos
FROM (VALUES
  ('python', 5, true, 1),
  ('fastapi', 5, true, 2),
  ('anthropic_claude', 5, true, 3),
  ('langgraph', 4, true, 4),
  ('postgresql', 4, true, 5),
  ('redis', 4, true, 6),
  ('aws', 4, true, 7),
  ('docker', 4, false, 8),
  ('clean_architecture', 4, false, 9),
  ('rest_api', 4, false, 10),
  ('celery', 3, false, 11),
  ('pytest', 4, false, 12),
  ('grafana', 3, false, 13),
  ('typescript', 4, false, 14),
  ('react', 3, false, 15)
) AS v(code, level, pinned, pos)
JOIN skill s ON s.code = v.code
CROSS JOIN (SELECT id FROM experience WHERE code = 'patrimore_ai_backend') e
ON CONFLICT DO NOTHING;

-- ─── Patrimore — AI Agent Developer Intern ──────────────────
INSERT INTO skill_usages (skill_id, source_id, source_type, level, started_at, ended_at, is_archived, is_pinned, position)
SELECT s.id, e.id, 'experience', v.level, '2026-03-01'::date, '2026-05-29'::date, false, v.pinned, v.pos
FROM (VALUES
  ('langgraph', 3, true, 1),
  ('fastapi', 4, true, 2),
  ('python', 4, true, 3),
  ('anthropic_claude', 4, true, 4),
  ('aws', 3, true, 5),
  ('grafana', 3, false, 6),
  ('docker', 3, false, 7),
  ('postgresql', 3, false, 8),
  ('rest_api', 3, false, 9)
) AS v(code, level, pinned, pos)
JOIN skill s ON s.code = v.code
CROSS JOIN (SELECT id FROM experience WHERE code = 'patrimore') e
ON CONFLICT DO NOTHING;

COMMIT;
