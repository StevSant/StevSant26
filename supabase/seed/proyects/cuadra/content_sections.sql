-- ============================================================
-- Cuadra - Content Sections & Translations
-- ============================================================
BEGIN;

INSERT INTO content_section (entity_type, entity_id, section_key, icon, position, is_archived, is_pinned)
VALUES
  ('project', (SELECT id FROM project WHERE code = 'cuadra'), 'overview', 'info', 1, false, true),
  ('project', (SELECT id FROM project WHERE code = 'cuadra'), 'architecture', 'account_tree', 2, false, true),
  ('project', (SELECT id FROM project WHERE code = 'cuadra'), 'challenges', 'warning', 3, false, false)
ON CONFLICT DO NOTHING;

INSERT INTO content_section_translation (content_section_id, language_id, title, body)
VALUES
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'cuadra') AND section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'es'), 'Descripción General',
   E'Cada mes, los contadores en Ecuador reúnen cientos de comprobantes electrónicos por cliente antes de poder declarar. **Cuadra** concentra ese trabajo en un solo lugar.\n\n1. La extensión de Chrome ayuda a reunir los comprobantes del mes desde el portal tributario.\n2. Cuadra compara su conteo con el del portal, para que se note si falta algún documento.\n3. El contador revisa las novedades y clasifica las compras.\n4. Cuadra genera el Excel y controla los vencimientos de cada cliente.\n\nEl código es privado porque es un producto comercial.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'cuadra') AND section_key = 'overview'),
   (SELECT id FROM language WHERE code = 'en'), 'Overview',
   E'Every month, accountants in Ecuador gather hundreds of electronic invoices per client before they can file taxes. **Cuadra** brings that work into one place.\n\n1. The Chrome extension helps collect the month''s vouchers from the tax portal.\n2. Cuadra compares its count with the portal''s, so missing documents stand out.\n3. The accountant reviews issues and classifies purchases.\n4. Cuadra generates the Excel workbook and tracks each client''s due dates.\n\nThe code is private because it is a commercial product.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'cuadra') AND section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'es'), 'Arquitectura',
   E'• **Backend:** servicio en FastAPI que procesa el XML de los comprobantes y genera los archivos de Excel.\n• **Aplicación web:** Angular 22 con signals.\n• **Extensión:** extensión de Chrome escrita en TypeScript.\n• **IA:** Claude con salidas estructuradas, para sugerir categorías de compras y leer comprobantes físicos.\n• **Entrega:** Docker en AWS para la API, Vercel para la aplicación web y GitHub Actions para pruebas y versiones.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'cuadra') AND section_key = 'architecture'),
   (SELECT id FROM language WHERE code = 'en'), 'Architecture',
   E'• **Backend:** FastAPI service that parses the invoice XML and generates the workbooks.\n• **Web app:** Angular 22 with signals.\n• **Extension:** Chrome extension written in TypeScript.\n• **AI:** Claude with structured outputs, to suggest purchase categories and read paper receipts.\n• **Delivery:** Docker on AWS for the API, Vercel for the web app, and GitHub Actions for tests and releases.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'cuadra') AND section_key = 'challenges'),
   (SELECT id FROM language WHERE code = 'es'), 'Retos',
   E'• **IA que conoce sus límites:** las sugerencias por debajo de un umbral de confianza quedan para el contador.\n• **La persona mantiene el control:** la extensión nunca inicia sesión por el usuario, no guarda credenciales del portal ni resuelve CAPTCHAs.\n• **Datos separados por cliente:** cada cuenta ve solo a sus propios contribuyentes.\n• **Reglas tributarias que cambian:** tarifas, feriados y vencimientos viven en catálogos editables con historial.'),
  ((SELECT id FROM content_section WHERE entity_type = 'project' AND entity_id = (SELECT id FROM project WHERE code = 'cuadra') AND section_key = 'challenges'),
   (SELECT id FROM language WHERE code = 'en'), 'Challenges',
   E'• **AI that knows its limits:** suggestions below a confidence threshold are left for the accountant.\n• **The person stays in control:** the extension never signs in for the user, stores tax portal credentials or solves CAPTCHAs.\n• **Separate client data:** each account sees only its own taxpayers.\n• **Changing tax rules:** rates, holidays and due dates live in editable catalogs with history.')
ON CONFLICT DO NOTHING;

COMMIT;
