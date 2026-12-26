-- Conservar referencias de pedidos anteriores sin publicar las tiradas viejas.
ALTER TABLE reading_types ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;
DELETE FROM form_fields;
DELETE FROM reading_types WHERE NOT EXISTS (SELECT 1 FROM orders WHERE reading_type_id = reading_types.id)
 AND NOT EXISTS (SELECT 1 FROM readings WHERE reading_type_id = reading_types.id);
UPDATE reading_types SET archived = 1, active = 0, slug = 'archivo-' || id;

INSERT INTO reading_types (id,slug,name,price_ars,card_count,description,prompt_template,sort_order) VALUES
('lectura-general', 'lectura-general', 'Lectura General', 7500, 5, 'Una mirada a tu presente, lo que estás dejando atrás y los caminos que se abren.', 'Momento actual, influencia del pasado, recurso disponible, desafío y próximo paso. Hacé una lectura abierta sin asumir una consulta concreta. Usá una entrada por carta en orden y respetá su nombre y orientación. No repitas apellidos ni fechas de nacimiento. Respondé en JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}', 0),
('lectura-vincular', 'lectura-vincular', 'Lectura Vincular', 7500, 5, 'Explorá el vínculo entre dos personas y hacé tu pregunta sobre lo que pasa entre ustedes.', 'Tu perspectiva, la otra perspectiva posible, punto de encuentro, tensión y consejo. Respondé la pregunta sin dar por ciertos los pensamientos de la otra persona ni asumir que es una pareja. Usá una entrada por carta en orden y respetá su nombre y orientación. No repitas apellidos ni fechas de nacimiento. Respondé en JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}', 1),
('lectura-trabajo', 'lectura-trabajo', 'Camino Laboral', 5500, 3, 'Explorá tu situación laboral y descubrí qué recursos podés poner en juego.', 'Situación laboral, recurso poco visible y próximo paso. Enfocá el consejo en la consulta laboral. Usá una entrada por carta en orden y respetá su nombre y orientación. No repitas apellidos ni fechas de nacimiento. Respondé en JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}', 2),
('lectura-decisiones', 'lectura-decisiones', 'Toma de Decisiones', 4500, 3, 'Compará dos caminos y reconocé qué pesa en tu decisión.', 'Qué aporta la primera opción, qué aporta la segunda y criterio para elegir. Contrastá las alternativas sin decidir por la persona. Usá una entrada por carta en orden y respetá su nombre y orientación. No repitas apellidos ni fechas de nacimiento. Respondé en JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}', 3),
('lectura-interior', 'lectura-interior', 'Autoconocimiento', 4500, 3, 'Reconocé un patrón personal y encontrá una forma de empezar a cambiarlo.', 'Patrón que se repite, fortaleza personal y práctica cotidiana. Proponé un ejercicio breve de reflexión. Usá una entrada por carta en orden y respetá su nombre y orientación. No repitas apellidos ni fechas de nacimiento. Respondé en JSON: {"titulo":"...","intro":"...","cartas":[{"posicion":"...","carta":"...","orientacion":"...","interpretacion":"..."}],"cierre":"..."}', 4);

INSERT INTO form_fields (id,reading_type_id,field_type,label,required,sort_order) VALUES
('general_nombre', 'lectura-general', 'text', 'Tu nombre', 1, 0),
('general_apellido', 'lectura-general', 'text', 'Tu apellido', 1, 1),
('general_nacimiento', 'lectura-general', 'date', 'Tu fecha de nacimiento', 1, 2),
('vincular_nombre', 'lectura-vincular', 'text', 'Tu nombre', 1, 0),
('vincular_apellido', 'lectura-vincular', 'text', 'Tu apellido', 1, 1),
('vincular_nacimiento', 'lectura-vincular', 'date', 'Tu fecha de nacimiento', 1, 2),
('vincular_nombre_otra_persona', 'lectura-vincular', 'text', 'Nombre de la otra persona', 1, 3),
('vincular_apellido_otra_persona', 'lectura-vincular', 'text', 'Apellido de la otra persona', 1, 4),
('vincular_nacimiento_otra_persona', 'lectura-vincular', 'date', 'Fecha de nacimiento de la otra persona', 1, 5),
('vincular_pregunta', 'lectura-vincular', 'textarea', '¿Qué querés preguntar sobre el vínculo?', 1, 6),
('trabajo_nombre', 'lectura-trabajo', 'text', 'Tu nombre', 1, 0),
('trabajo_apellido', 'lectura-trabajo', 'text', 'Tu apellido', 1, 1),
('trabajo_nacimiento', 'lectura-trabajo', 'date', 'Tu fecha de nacimiento', 1, 2),
('trabajo_pregunta', 'lectura-trabajo', 'textarea', '¿Qué te gustaría consultar sobre tu trabajo?', 1, 3),
('decisiones_nombre', 'lectura-decisiones', 'text', 'Tu nombre', 1, 0),
('decisiones_apellido', 'lectura-decisiones', 'text', 'Tu apellido', 1, 1),
('decisiones_nacimiento', 'lectura-decisiones', 'date', 'Tu fecha de nacimiento', 1, 2),
('decisiones_pregunta', 'lectura-decisiones', 'textarea', '¿Entre qué dos opciones estás dudando?', 1, 3),
('interior_nombre', 'lectura-interior', 'text', 'Tu nombre', 1, 0),
('interior_apellido', 'lectura-interior', 'text', 'Tu apellido', 1, 1),
('interior_nacimiento', 'lectura-interior', 'date', 'Tu fecha de nacimiento', 1, 2),
('interior_pregunta', 'lectura-interior', 'textarea', '¿Qué aspecto de vos querés entender mejor?', 1, 3);
