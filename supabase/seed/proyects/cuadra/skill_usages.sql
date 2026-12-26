-- ============================================================
-- Cuadra - Skill Usages
-- ============================================================
BEGIN;

INSERT INTO skill_usages (skill_id, source_id, source_type, level, started_at, is_archived, is_pinned, position)
VALUES
  ((SELECT id FROM skill WHERE code = 'python'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 4, '2026-10-08', false, true, 1),
  ((SELECT id FROM skill WHERE code = 'fastapi'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 4, '2026-10-08', false, true, 2),
  ((SELECT id FROM skill WHERE code = 'angular'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 4, '2026-10-08', false, true, 3),
  ((SELECT id FROM skill WHERE code = 'anthropic_claude'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 4, '2026-10-08', false, true, 4),
  ((SELECT id FROM skill WHERE code = 'typescript'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 4, '2026-10-08', false, false, 5),
  ((SELECT id FROM skill WHERE code = 'aws'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 3, '2026-10-08', false, false, 6),
  ((SELECT id FROM skill WHERE code = 'docker'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 3, '2026-10-08', false, false, 7),
  ((SELECT id FROM skill WHERE code = 'github_actions'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 3, '2026-10-08', false, false, 8),
  ((SELECT id FROM skill WHERE code = 'playwright'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 3, '2026-10-08', false, false, 9),
  ((SELECT id FROM skill WHERE code = 'pytest'), (SELECT id FROM project WHERE code = 'cuadra'), 'project', 4, '2026-10-08', false, false, 10)
ON CONFLICT DO NOTHING;

COMMIT;
