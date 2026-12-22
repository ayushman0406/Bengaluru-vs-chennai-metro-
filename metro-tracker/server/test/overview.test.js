import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { createApp } from '../src/app.js';
import { OVERVIEW_PATH } from '../src/config.js';
import { openDb } from '../src/db/index.js';
import { migrate } from '../src/db/migrate.js';
import { buildOverview, UNAVAILABLE } from '../src/lib/overview.js';
import { loadSeed } from '../src/seed/seed.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../src/seed/${name}`, import.meta.url), 'utf8'));
const seed = read('seed.json');
const costs = read('costs.json');
const baseline = { ...seed, phases: costs.phases };
const noScrape = { lastRun: null, sources: [], metrics: [], news: [] };

const haveSnapshot = existsSync(OVERVIEW_PATH);
const snapshot = haveSnapshot ? await import(pathToFileURL(OVERVIEW_PATH).href) : null;

describe('the overview recomputed from the baseline', { skip: !haveSnapshot && 'web/src/data/overview.js is not beside the server' }, () => {
  const live = buildOverview(baseline, noScrape, { asOf: snapshot.UPDATED_AT });

  it('has every export of overview.js', () => {
    for (const key of Object.keys(snapshot)) assert.ok(key in live, `missing ${key}`);
  });

  it('scores the same rounds the same way, and shows the unscored ones without counting them', () => {
    assert.deepEqual(live.SCORE, snapshot.SCORE);
    for (const r of snapshot.ROUNDS) {
      const mine = live.ROUNDS.find((x) => x.id === r.id);
      assert.deepEqual([mine.scored, mine.winner, mine.blr, mine.maa], [r.scored, r.winner, r.blr, r.maa], r.id);
    }
  });

  it('rolls up each city and both cities to the same figures', () => {
    const keys = ['opened', 'overrunCr', 'overrunPct', 'yearsLate', 'delayMonths', 'openKm', 'sanctionedKm', 'costPerKm', 'stations', 'lateCorridors', 'totalCorridors', 'worse'];
    for (const code of ['BLR', 'MAA']) for (const k of keys) assert.deepEqual(live.CITIES[code][k], snapshot.CITIES[code][k], `${code}.${k}`);
    assert.deepEqual(live.COMBINED, snapshot.COMBINED);
  });

  it('measures every corridor delay against its first deadline', () => {
    for (const c of snapshot.CORRIDORS) {
      const mine = live.CORRIDORS.find((x) => x.id === c.id);
      assert.deepEqual([mine.delayMonths, mine.delayLabel], [c.delayMonths, c.delayLabel], c.id);
    }
  });

  it('derives each phase cost the same way (cost per km within rounding of the snapshot km)', () => {
    for (const p of snapshot.PHASES) {
      const mine = live.PHASES.find((x) => x.id === p.id);
      assert.deepEqual([mine.currentCr, mine.currentYear, mine.overrunPct], [p.currentCr, p.currentYear, p.overrunPct], p.id);
      assert.ok(Math.abs(mine.costPerKm - p.costPerKm) / p.costPerKm <= 0.01, `${p.id} cost per km ${mine.costPerKm} vs ${p.costPerKm}`);
    }
  });

  it('lists the same openings and baseline gaps', () => {
    assert.deepEqual(live.OPENINGS, snapshot.OPENINGS);
    assert.deepEqual(live.GAPS, snapshot.GAPS);
  });
});

describe('missing figures', () => {
  it('stay null and unscored, never 0', () => {
    const metros = baseline.metros.map((m) => (m.code === 'MAA' ? { ...m, networkKm: null } : m));
    const live = buildOverview({ ...baseline, metros }, noScrape, { asOf: '2026-11-01' });
    const network = live.ROUNDS.find((r) => r.id === 'network');
    assert.deepEqual(network.maa, { value: null, label: UNAVAILABLE });
    assert.equal(network.winner, null);
    assert.equal(live.SCORE.rounds, 5); // delivery needs the network length; network length itself is never scored
    assert.equal(live.CITIES.MAA.openKm, null);
    const p3 = live.CORRIDORS.find((c) => c.id === 'blr-p3');
    assert.equal(p3.delayMonths, null);
  });
});

describe('API', () => {
  const db = openDb(':memory:');
  migrate(db);
  loadSeed(db, { seed, costs });
  let scrapes = 0;
  const app = createApp({ db, adminToken: 'secret', scrape: async () => ({ runId: ++scrapes, status: 'ok', results: [] }) });
  const server = createServer(app);
  const ready = new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const call = async (path, init) => {
    await ready;
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, init);
    return { status: res.status, body: await res.json() };
  };

  it('serves the overview in the shape the page reads, before any scrape', async () => {
    const { status, body } = await call('/api/overview');
    assert.equal(status, 200);
    assert.equal(body.SCORE.rounds, 6);
    assert.equal(body.ROUNDS.length, 8);
    assert.equal(body.SCRAPED_LABEL, null);
    assert.equal(body.meta.source, 'api');
  });

  it('refreshes only with the admin token, and at most once in ten minutes', async () => {
    assert.equal((await call('/api/refresh', { method: 'POST' })).status, 401);
    const first = await call('/api/refresh', { method: 'POST', headers: { 'x-admin-token': 'secret' } });
    assert.deepEqual([first.status, first.body.runId], [200, 1]);
    assert.equal((await call('/api/refresh', { method: 'POST', headers: { 'x-admin-token': 'secret' } })).status, 429);
    server.close();
    db.close();
  });
});
