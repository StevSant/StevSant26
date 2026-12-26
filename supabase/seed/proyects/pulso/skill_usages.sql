-- ============================================================
-- Pulso - Skill Usages
-- ============================================================
BEGIN;

INSERT INTO skill_usages (skill_id, source_id, source_type, level, started_at, is_archived, is_pinned, position)
VALUES
  ((SELECT id FROM skill WHERE code = 'typescript'), (SELECT id FROM project WHERE code = 'pulso'), 'project', 4, '2026-07-21', false, true, 1),
  ((SELECT id FROM skill WHERE code = 'openai'), (SELECT id FROM project WHERE code = 'pulso'), 'project', 4, '2026-07-21', false, true, 2),
  ((SELECT id FROM skill WHERE code = 'supabase'), (SELECT id FROM project WHERE code = 'pulso'), 'project', 4, '2026-07-21', false, true, 3),
  ((SELECT id FROM skill WHERE code = 'react'), (SELECT id FROM project WHERE code = 'pulso'), 'project', 3, '2026-07-21', false, true, 4),
  ((SELECT id FROM skill WHERE code = 'postgresql'), (SELECT id FROM project WHERE code = 'pulso'), 'project', 4, '2026-07-21', false, false, 5),
  ((SELECT id FROM skill WHERE code = 'tailwindcss'), (SELECT id FROM project WHERE code = 'pulso'), 'project', 3, '2026-07-21', false, false, 6),
  ((SELECT id FROM skill WHERE code = 'clean_architecture'), (SELECT id FROM project WHERE code = 'pulso'), 'project', 4, '2026-07-21', false, false, 7)
ON CONFLICT DO NOTHING;

COMMIT;
