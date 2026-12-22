import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { OVERVIEW_PATH, config } from '../config.js';
import { SCHEMA_VERSION, openDb, schemaVersion, setMeta } from '../db/index.js';
import { migrate } from '../db/migrate.js';
import { isMain } from '../lib/cli.js';
import { differences, recompute } from './accept.js';
import { importText, readCurated, writeSeed } from './generate.js';

/** Changes whenever anything in the curated figures does. */
export const versionOf = ({ seed, costs }) => createHash('sha256').update(JSON.stringify([seed, costs])).digest('hex');

/** Replaces the curated figures in the database. Scrape history is untouched. */
export function loadSeed(db, { seed, costs }) {
  db.transaction(() => {
    for (const table of ['station_events', 'line_baseline', 'lines', 'phases', 'metros']) db.run(`DELETE FROM ${table}`);

    for (const m of seed.metros) {
      db.run(
        'INSERT INTO metros (code, name, system, agency, opened, color, fill, network_km, network_stations, source_url, source_note, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        m.code, m.name, m.system, m.agency, m.opened, m.color, m.fill, m.networkKm, m.networkStations, m.sourceUrl, m.sourceNote, m.sort,
      );
    }
    for (const p of costs.phases) {
      db.run(
        `INSERT INTO phases (id, metro, name, km, sanctioned_cr, sanctioned_year, revised_cr, revised_year, still_rising, known_gaps, source_url, source_note, sort)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p.id, p.metro, p.name, p.km, p.sanctionedCr, p.sanctionedYear, p.revisedCr, p.revisedYear, p.stillRising,
        JSON.stringify(p.knownGaps ?? []), p.sourceUrl, p.sourceNote, p.sort,
      );
    }
    for (const c of seed.corridors) {
      db.run(
        'INSERT INTO lines (id, metro, name, terminals, phase_label, phase_ids, color, wikipedia_match, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        c.id, c.metro, c.name, c.terminals, c.phase, JSON.stringify(c.phaseIds), c.color, c.wikipedia ? JSON.stringify(c.wikipedia) : null, c.sort,
      );
      db.run(
        `INSERT INTO line_baseline (line_id, status, planned_km, planned_stations, original_date, expected_date, opened_date, source_url, source_note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        c.id, c.status, c.plannedKm, c.plannedStations, c.original, c.expected, c.opened, c.sourceUrl, c.sourceNote,
      );
    }
    for (const o of seed.openings) {
      db.run(
        'INSERT INTO station_events (metro, line_id, line_name, name, date, stations, km, source_url, source_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        o.metro, o.corridorId, o.line, o.name, o.date, o.stations, o.km, o.sourceUrl, o.sourceNote,
      );
    }
    setMeta(db, 'curated_at', seed.curatedAt);
    setMeta(db, 'generated_from', seed.generatedFrom);
    setMeta(db, 'rounds', seed.rounds);
    setMeta(db, 'rules', seed.rules);
    setMeta(db, 'kept', seed.kept ?? []);
    setMeta(db, 'line_colors', seed.lineColors);
    setMeta(db, 'seeded_at', new Date().toISOString());
    setMeta(db, 'loaded', versionOf({ seed, costs }));
  });
}

if (isMain(import.meta.url)) {
  // overview.js is the source of truth while the web app sits beside the server, so start from it.
  if (existsSync(OVERVIEW_PATH)) {
    const before = readFileSync(OVERVIEW_PATH, 'utf8');
    const text = await recompute(before);
    if (text !== before) {
      const changes = differences(await importText(before), await importText(text));
      writeFileSync(OVERVIEW_PATH, text);
      console.log(`Worked out again in overview.js: ${changes.map((c) => c.path).join(', ')}.`);
    }
    const generated = await readCurated();
    const changed = writeSeed(generated);
    if (changed.length) console.log(`Regenerated ${changed.join(', ')} from ${generated.seed.generatedFrom.file}.`);
    for (const w of generated.warnings) console.warn(`  note: ${w}`);
  } else {
    console.log(`No ${OVERVIEW_PATH}; loading the committed seed.json and costs.json as they are.`);
  }

  const db = openDb(config.dbPath);
  if (schemaVersion(db) < SCHEMA_VERSION) migrate(db);
  const files = await readCurated();
  loadSeed(db, files);
  const count = (table) => db.get(`SELECT COUNT(*) AS n FROM ${table}`).n;
  console.log(
    `Curated baseline (checked ${files.seed.curatedAt}) loaded into ${db.file}: ${count('metros')} metros, ` +
      `${count('lines')} corridors, ${count('phases')} phases, ${count('station_events')} section openings.`,
  );
  db.close();
}
