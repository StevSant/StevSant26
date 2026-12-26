-- ============================================================
-- Master Seed Script — Executes all seed files in dependency order
-- ============================================================
-- Usage:  psql -f supabase/seed/_run_all.sql
--    or:  run via Supabase dashboard / CLI
-- ============================================================

-- ─── 1. Base / Independent Tables ───────────────────────────
\ir languages.sql
\ir profile.sql
\ir skill_categories.sql

-- ─── 2. Skills (depends on skill_category + language) ───────
\ir skill.sql

-- ─── 3. Other Entities (depend on language for translations)─
\ir competitions.sql
\ir education.sql
\ir events.sql
\ir experience.sql

-- ─── 4. Projects ────────────────────────────────────────────
\ir proyects/streamflow/projects.sql
\ir proyects/hackathon/projects.sql
\ir proyects/centinela/projects.sql
\ir proyects/mesaya/projects.sql
\ir proyects/hiresense/projects.sql
\ir proyects/midas/projects.sql
\ir proyects/pulso/projects.sql
\ir proyects/cuadra/projects.sql

-- ─── 5. Skill Usages (depend on projects + skill + language)─
\ir experiences/skill_usages.sql
\ir proyects/streamflow/skill_usages.sql
\ir proyects/hackathon/skill_usages.sql
\ir proyects/centinela/skill_usages.sql
\ir proyects/mesaya/skill_usages.sql
\ir proyects/hiresense/skill_usages.sql
\ir proyects/midas/skill_usages.sql
\ir proyects/pulso/skill_usages.sql
\ir proyects/cuadra/skill_usages.sql

-- ─── 6. Content Sections (depend on projects + language) ────
\ir experiences/content_sections.sql
\ir proyects/streamflow/content_sections.sql
\ir proyects/hackathon/content_sections.sql
\ir proyects/centinela/content_sections.sql
\ir proyects/mesaya/content_sections.sql
\ir proyects/hiresense/content_sections.sql
\ir proyects/midas/content_sections.sql
\ir proyects/pulso/content_sections.sql
\ir proyects/cuadra/content_sections.sql
