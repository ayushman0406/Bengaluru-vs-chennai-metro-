import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';

export const SCHEMA_VERSION = 2;

/* node:sqlite cannot bind undefined or booleans, so every parameter goes through here.
   Parameters are positional (`?`) because named-parameter binding changed across Node 22 releases. */
const bindable = (value) => {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value;
};

/** A thin wrapper over node:sqlite's DatabaseSync. */
export function openDb(file = config.dbPath) {
  mkdirSync(path.dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

  const db = {
    raw,
    file,
    exec: (sql) => raw.exec(sql),
    run: (sql, ...params) => raw.prepare(sql).run(...params.map(bindable)),
    get: (sql, ...params) => raw.prepare(sql).get(...params.map(bindable)),
    all: (sql, ...params) => raw.prepare(sql).all(...params.map(bindable)),
    /** Runs fn inside one transaction; any throw rolls the whole thing back. */
    transaction(fn) {
      raw.exec('BEGIN');
      try {
        const result = fn(db);
        raw.exec('COMMIT');
        return result;
      } catch (err) {
        raw.exec('ROLLBACK');
        throw err;
      }
    },
    close: () => raw.close(),
  };
  return db;
}

export const schemaVersion = (db) => db.get('PRAGMA user_version').user_version;

/** Throws a message that says which npm script to run when the database is not ready. */
export function assertReady(db) {
  if (schemaVersion(db) < SCHEMA_VERSION) {
    throw new Error(`Database at ${db.file} has no schema. Run \`npm run migrate\` first.`);
  }
  const seeded = db.get('SELECT COUNT(*) AS n FROM metros').n;
  if (!seeded) throw new Error(`Database at ${db.file} has no curated baseline. Run \`npm run seed\` first.`);
}

export function getMeta(db, key, fallback = null) {
  const row = db.get('SELECT value FROM meta WHERE key = ?', key);
  return row ? JSON.parse(row.value) : fallback;
}

export function setMeta(db, key, value) {
  db.run('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, JSON.stringify(value));
}
