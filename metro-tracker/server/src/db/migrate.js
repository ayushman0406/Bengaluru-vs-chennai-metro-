import { readFileSync } from 'node:fs';
import { config } from '../config.js';
import { isMain } from '../lib/cli.js';
import { SCHEMA_VERSION, openDb, schemaVersion } from './index.js';

export function migrate(db) {
  const before = schemaVersion(db);
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  // CREATE TABLE IF NOT EXISTS leaves older tables as they were, so columns added later go in here.
  const columns = (table) => db.all(`PRAGMA table_info(${table})`).map((c) => c.name);
  if (!columns('metros').includes('opened')) db.exec('ALTER TABLE metros ADD COLUMN opened TEXT');
  db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  return { before, after: SCHEMA_VERSION };
}

if (isMain(import.meta.url)) {
  const db = openDb(config.dbPath);
  const { before, after } = migrate(db);
  const tables = db.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map((t) => t.name);
  console.log(`Schema v${after} ${before === after ? 'already in place' : before ? `upgraded from v${before}` : 'created'} at ${db.file}`);
  console.log(`Tables: ${tables.join(', ')}`);
  db.close();
}
