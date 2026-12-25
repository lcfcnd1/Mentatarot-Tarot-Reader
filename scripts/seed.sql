-- Seed reading types and form fields (run after migrations)

DELETE FROM form_fields;
DELETE FROM reading_types;

INSERT INTO reading_types (id, slug, name, description, price_ars, card_count, prompt_template, active, sort_order) VALUES
(
  'rt-amor',
  'lectura-amor',
  'Lectura de Amor',
  'Tres cartas para explorar vínculos, deseo y caminos del corazón.',
  4500,
  3,
  'Sos una lectora de tarot con voz cálida rioplatense (voseo). Interpretá las cartas en posiciones: Pasado emocional, Presente del vínculo, Camino posible. Usá las respuestas del consultante sobre su situación amorosa. Nunca menciones tecnología ni automatización. Respondé en JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}',
  1,
  0
),
(
  'rt-laboral',
  'decision-laboral',
  'Decisión Laboral',
  'Tres cartas para claridad sobre trabajo, oportunidades y próximos pasos.',
  5500,
  3,
  'Sos una lectora de tarot rioplatense (voseo). Posiciones: Situación actual laboral, Obstáculo u oportunidad oculta, Consejo práctico. Integrá las respuestas del consultante sobre su contexto profesional. Voz mística pero concreta. JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}',
  1,
  1
),
(
  'rt-general',
  'tirada-general',
  'Tirada General',
  'Cinco cartas para una visión amplia de tu momento vital.',
  7500,
  5,
  'Sos una lectora de tarot rioplatense. Cinco posiciones: Centro (tema principal), Pasado reciente, Futuro cercano, Consejo, Resultado posible. Usá las respuestas del consultante. JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}',
  1,
  2
);

INSERT INTO form_fields (id, reading_type_id, field_type, label, placeholder, required, options_json, sort_order) VALUES
('ff-amor-1', 'rt-amor', 'text', 'Tu nombre o apodo', 'Cómo te llamamos', 1, NULL, 0),
('ff-amor-2', 'rt-amor', 'textarea', 'Contanos sobre tu situación amorosa', 'Qué te inquieta o qué querés saber', 1, NULL, 1),
('ff-amor-3', 'rt-amor', 'select', 'Estado del vínculo', NULL, 1, '["Soltero/a","En pareja","Complicado","Recién separado/a"]', 2),

('ff-lab-1', 'rt-laboral', 'text', 'Tu nombre', NULL, 1, NULL, 0),
('ff-lab-2', 'rt-laboral', 'textarea', 'Tu situación laboral actual', 'Trabajo, búsqueda, decisión pendiente', 1, NULL, 1),
('ff-lab-3', 'rt-laboral', 'date', 'Fecha relevante (opcional)', NULL, 0, NULL, 2),

('ff-gen-1', 'rt-general', 'text', 'Tu nombre', NULL, 1, NULL, 0),
('ff-gen-2', 'rt-general', 'textarea', '¿Qué área te preocupa más?', 'Amor, trabajo, salud, familia...', 1, NULL, 1),
('ff-gen-3', 'rt-general', 'select', 'Momento que atravesás', NULL, 1, '["Transición","Estabilidad","Crisis creativa","Búsqueda interior"]', 2);