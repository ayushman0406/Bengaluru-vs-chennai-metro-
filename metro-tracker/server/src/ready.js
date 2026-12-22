import { SCHEMA_VERSION, getMeta, schemaVersion } from './db/index.js';
import { migrate } from './db/migrate.js';
import { readCurated } from './seed/generate.js';
import { loadSeed, versionOf } from './seed/seed.js';

/**
 * Gets a database ready to use and keeps it so: every command calls this first, and the server again each
 * minute. It creates or upgrades the schema, then loads the curated figures if they have changed since they
 * were last loaded. A file with a mistake in it (it may be half way through being edited) is left alone, as
 * long as the database has good figures to go on with.
 */
export async function bringUpToDate(db, read = readCurated) {
  const outdated = schemaVersion(db) < SCHEMA_VERSION;
  if (outdated) migrate(db); // its new columns are empty until the figures are loaded again
  try {
    const curated = await read();
    if (!outdated && versionOf(curated) === getMeta(db, 'loaded')) return { loaded: false, problem: null };
    loadSeed(db, curated);
    return { loaded: true, problem: null };
  } catch (err) {
    if (!db.get('SELECT COUNT(*) AS n FROM metros').n) throw err;
    return { loaded: false, problem: `Still using the figures loaded before: ${err.message}` };
  }
}
