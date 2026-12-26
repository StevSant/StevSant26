-- ============================================================
-- Cuadra - Project & Translations
-- ============================================================
BEGIN;

INSERT INTO project (code, url, created_at, is_archived, is_pinned, position)
VALUES ('cuadra', NULL, '2026-10-08', false, true, 3)
ON CONFLICT (code) DO NOTHING;

INSERT INTO project_translation (project_id, language_id, title, description)
VALUES
  ((SELECT id FROM project WHERE code = 'cuadra'), (SELECT id FROM language WHERE code = 'es'),
   'Cuadra - Gestión tributaria para contadores',
   'Aplicación web y extensión de Chrome que ayudan a contadores en Ecuador a preparar las declaraciones mensuales. Reúne los comprobantes electrónicos del SRI, verifica que no falte ninguno y genera el Excel que el contador necesita. Claude sugiere cómo clasificar las compras y el contador decide. La diseñé, construí y desplegué por mi cuenta.'),
  ((SELECT id FROM project WHERE code = 'cuadra'), (SELECT id FROM language WHERE code = 'en'),
   'Cuadra - Tax Workspace for Accountants',
   'Web app and Chrome extension that help accountants in Ecuador prepare monthly tax filings. It collects electronic invoices from the national tax authority (SRI), checks that none are missing and builds the Excel workbook the accountant needs. Claude suggests how to classify purchases, and the accountant decides. I designed, built and deployed it on my own.')
ON CONFLICT (project_id, language_id) DO NOTHING;

COMMIT;
