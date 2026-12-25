import type { D1Database } from "@cloudflare/workers-types";

const STATEMENTS = [
  "DROP TABLE IF EXISTS readings",
  "DROP TABLE IF EXISTS webhook_events",
  "DROP TABLE IF EXISTS orders",
  "DROP TABLE IF EXISTS form_fields",
  "DROP TABLE IF EXISTS reading_types",
  "DROP TABLE IF EXISTS sessions",
  "DROP TABLE IF EXISTS users",
  `CREATE TABLE users (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    name TEXT,
    google_sub TEXT UNIQUE,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE reading_types (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price_ars INTEGER NOT NULL,
    card_count INTEGER NOT NULL,
    prompt_template TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE orders (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    reading_type_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    price_ars INTEGER NOT NULL,
    answers_json TEXT NOT NULL,
    mp_preference_id TEXT,
    mp_payment_id TEXT UNIQUE,
    paid_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE webhook_events (
    mp_payment_id TEXT PRIMARY KEY NOT NULL,
    order_id TEXT NOT NULL,
    processed_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
];

export async function resetTestSchema(db: D1Database): Promise<void> {
  for (const sql of STATEMENTS) {
    await db.prepare(sql).run();
  }
}