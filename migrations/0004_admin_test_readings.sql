-- Pruebas de lectura del panel admin (separadas de pedidos y lecturas de clientes)

CREATE TABLE admin_test_readings (
  id TEXT PRIMARY KEY NOT NULL,
  admin_user_id TEXT NOT NULL REFERENCES users(id),
  admin_email TEXT NOT NULL,
  reading_type_id TEXT NOT NULL REFERENCES reading_types(id),
  reading_type_name TEXT NOT NULL,
  prompt_snapshot TEXT NOT NULL,
  answers_json TEXT NOT NULL,
  cards_json TEXT NOT NULL,
  content_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_admin_test_readings_created ON admin_test_readings(created_at DESC);
CREATE INDEX idx_admin_test_readings_type ON admin_test_readings(reading_type_id);