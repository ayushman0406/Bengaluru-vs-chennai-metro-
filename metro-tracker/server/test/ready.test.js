import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openDb } from '../src/db/index.js';
import { latestMetrics, loadBaseline, overview } from '../src/lib/query.js';
import { bringUpToDate } from '../src/ready.js';
import { seedFrom } from '../src/seed/generate.js';
import { NOVEMBER, seededDb } from './helpers.js';

const from = (text, kept) => () => seedFrom(text, kept);
const openKm = (db) => overview(db).CITIES.BLR.openKm;

describe('getting the database ready', () => {
  it('creates an empty one and fills it with the curated figures', async () => {
    const db = openDb(':memory:');
    assert.deepEqual(await bringUpToDate(db, from(NOVEMBER)), { loaded: true, problem: null });
    assert.equal(openKm(db), 96.1);
    db.close();
  });

  it('does nothing when the figures have not changed', async () => {
    const db = openDb(':memory:');
    await bringUpToDate(db, from(NOVEMBER));
    assert.deepEqual(await bringUpToDate(db, from(NOVEMBER)), { loaded: false, problem: null });
    db.close();
  });

  it('follows an edit to overview.js, and a decision to keep a figure', async () => {
    const db = openDb(':memory:');
    await bringUpToDate(db, from(NOVEMBER));
    const edited = NOVEMBER.replace('openKm: 96.1,', 'openKm: 103.6,');
    assert.equal((await bringUpToDate(db, from(edited))).loaded, true);
    assert.equal(openKm(db), 103.6);

    const kept = [{ id: 'blr-blue.stations', page: 32, source: 29, on: '2026-12-22', why: 'Checked.' }];
    assert.equal((await bringUpToDate(db, from(edited, kept))).loaded, true);
    assert.deepEqual(loadBaseline(db).kept, kept);
    db.close();
  });

  it('upgrades an older one and keeps every reading in it', async () => {
    const db = seededDb();
    db.exec(`ALTER TABLE line_metrics DROP COLUMN value_text; ALTER TABLE metros DROP COLUMN opened; DROP TABLE sections; PRAGMA user_version = 2;
      INSERT INTO scrape_runs (id, started_at, trigger, status) VALUES (1, '2026-11-02T12:00:00.000Z', 'cli', 'ok');
      INSERT INTO snapshots (id, run_id, source_id, metro, url, fetched_at, status) VALUES (1, 1, 'wikipedia_BLR', 'BLR', 'https://en.wikipedia.org/wiki/Namma_Metro', '2026-11-02T12:00:00.000Z', 'ok');
      INSERT INTO line_metrics (snapshot_id, metro, metric, value, confidence) VALUES (1, 'BLR', 'wiki_network_km', 96.1, 'high');`);
    await bringUpToDate(db, from(NOVEMBER));
    assert.deepEqual(latestMetrics(db).map((m) => [m.metric, m.value, m.confidence]), [['wiki_network_km', 96.1, 'high']]);
    assert.equal(loadBaseline(db).metros[0].opened, '2011-10-20');
    db.close();
  });
});

describe('a curated file with a mistake in it', () => {
  const mistakes = {
    'is half written': [NOVEMBER.slice(0, 4000), /overview\.js/],
    'has a figure in quotes': [NOVEMBER.replace('openKm: 96.1,', "openKm: '96.1',"), /BLR openKm .*"96\.1"/],
    'has 0 for a figure that is not known': [NOVEMBER.replace('plannedStations: 32,', 'plannedStations: 0,'), /blr-blue plannedStations .*0/],
    'has a date in words': [NOVEMBER.replace("expected: '2027-03',", "expected: 'March 2027',"), /blr-pink expected .*"March 2027"/],
  };

  for (const [name, [text, problem]] of Object.entries(mistakes)) {
    it(`leaves the last good figures in use when it ${name}`, async () => {
      const db = seededDb();
      const result = await bringUpToDate(db, from(text));
      assert.equal(result.loaded, false);
      assert.match(result.problem, problem);
      assert.equal(openKm(db), 96.1);
      db.close();
    });
  }

  it('stops the start when there is nothing to go on with', async () => {
    const db = openDb(':memory:');
    await assert.rejects(bringUpToDate(db, from(NOVEMBER.slice(0, 4000))), /overview\.js/);
    db.close();
  });
});
