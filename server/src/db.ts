/* SQLite through Node's built-in driver (node:sqlite) — one file on disk, no
   database server, no native add-ons. Back up DATA_DIR/store.db regularly. */

import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export type DB = DatabaseSync

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS orders (
  id                TEXT PRIMARY KEY,
  email             TEXT NOT NULL,
  status            TEXT NOT NULL CHECK (status IN ('pending','paid','refunded','cancelled')),
  provider          TEXT NOT NULL,
  provider_session  TEXT,
  provider_payment  TEXT,
  currency          TEXT NOT NULL,
  subtotal_cents    INTEGER NOT NULL,
  access_hash       TEXT NOT NULL,
  created_at        TEXT NOT NULL,
  paid_at           TEXT,
  refunded_at       TEXT
);
CREATE INDEX IF NOT EXISTS orders_email ON orders(email);
CREATE INDEX IF NOT EXISTS orders_payment ON orders(provider_payment);

CREATE TABLE IF NOT EXISTS order_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id      TEXT NOT NULL REFERENCES orders(id),
  product       TEXT NOT NULL,
  product_name  TEXT NOT NULL,
  plan          TEXT NOT NULL,
  plan_name     TEXT NOT NULL,
  price_cents   INTEGER NOT NULL,
  rules         TEXT NOT NULL,   -- JSON snapshot of the plan's license rules at purchase time
  license_id    TEXT
);

CREATE TABLE IF NOT EXISTS licenses (
  id                 TEXT PRIMARY KEY,
  key                TEXT NOT NULL UNIQUE,
  order_id           TEXT REFERENCES orders(id),
  email              TEXT NOT NULL,
  product            TEXT NOT NULL,
  plan               TEXT NOT NULL,
  status             TEXT NOT NULL CHECK (status IN ('active','revoked')),
  max_live           INTEGER NOT NULL,
  max_demo           INTEGER NOT NULL,       -- -1 = unlimited
  change_limit       INTEGER NOT NULL,       -- account changes allowed per rolling 365 days
  expires_at         TEXT,                   -- NULL = lifetime
  updates_until      TEXT,                   -- NULL = while the license is valid
  created_at         TEXT NOT NULL,
  revoked_at         TEXT,
  revoke_reason      TEXT
);
CREATE INDEX IF NOT EXISTS licenses_email ON licenses(email);

CREATE TABLE IF NOT EXISTS activations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  license_id    TEXT NOT NULL REFERENCES licenses(id),
  account       TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('live','demo')),
  server        TEXT,
  created_at    TEXT NOT NULL,
  last_seen_at  TEXT,
  released_at   TEXT
);
CREATE INDEX IF NOT EXISTS activations_license ON activations(license_id);

-- Every bind/release a buyer makes, for the yearly change limit and for support.
CREATE TABLE IF NOT EXISTS account_changes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  license_id  TEXT NOT NULL REFERENCES licenses(id),
  action      TEXT NOT NULL,
  account     TEXT NOT NULL,
  at          TEXT NOT NULL
);

-- Webhook idempotency: an event id is processed once.
CREATE TABLE IF NOT EXISTS webhook_events (
  id           TEXT PRIMARY KEY,
  provider     TEXT NOT NULL,
  type         TEXT NOT NULL,
  received_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notify_signups (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT NOT NULL,
  product     TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  unsub_token TEXT NOT NULL,
  UNIQUE(email, product)
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  topic       TEXT NOT NULL,
  email       TEXT NOT NULL,
  body        TEXT NOT NULL,
  order_ref   TEXT,
  created_at  TEXT NOT NULL
);
`

export function openDb(file: string): DB {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(SCHEMA)
  return db
}

export function now(): string {
  return new Date().toISOString()
}

/** Runs fn inside a transaction; rolls back on throw. */
export function tx<T>(db: DB, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}
