import type { D1Database } from "@cloudflare/workers-types";
import initial from "../migrations/0001_init.sql?raw";
import catalog from "../migrations/0003_catalogo.sql?raw";
import recovery from "../migrations/0002_recovery.sql?raw";
import adminTests from "../migrations/0004_admin_test_readings.sql?raw";

export async function resetTestSchema(db: D1Database) {
  const tables = [
    "admin_test_readings",
    "readings",
    "webhook_events",
    "orders",
    "form_fields",
    "reading_types",
    "sessions",
    "users",
  ];
  const statements = (initial + recovery + catalog + adminTests)
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  await db.batch([
    ...tables.map(table => db.prepare(`DROP TABLE IF EXISTS ${table}`)),
    ...statements.map(sql => db.prepare(sql)),
  ]);
}
