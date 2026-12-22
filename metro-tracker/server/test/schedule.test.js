import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, it } from 'node:test';
import { parseCron, previousRun } from '../src/cron.js';
import { createRefresher, dueSources } from '../src/refresh.js';
import { runScrape } from '../src/scrapers/runner.js';
import { SOURCES } from '../src/scrapers/sources.js';
import { sourceStatuses } from '../src/lib/query.js';
import { fakeWeb, seededDb } from './helpers.js';

const daily = parseCron('15 3 * * *');
const at = (day, hour, minute = 0, second = 0) => new Date(2026, 11, day, hour, minute, second);
const MIN = 60_000;

describe('the last time a schedule came round', () => {
  it('is today once the time has passed, and yesterday before it', () => {
    assert.deepEqual(previousRun(daily, at(22, 9)), at(22, 3, 15));
    assert.deepEqual(previousRun(daily, at(22, 3, 15, 30)), at(22, 3, 15));
    assert.deepEqual(previousRun(daily, at(22, 3, 14)), at(21, 3, 15));
  });

  it('follows weekly and monthly schedules back across days', () => {
    assert.deepEqual(previousRun(parseCron('0 6 * * 1'), at(22, 9)), at(21, 6)); // 21 December 2026 is a Monday
    assert.deepEqual(previousRun(parseCron('30 23 1 * *'), at(22, 9)), at(1, 23, 30));
  });

  it('gives nothing for a date that never comes', () => {
    assert.equal(previousRun(parseCron('0 0 31 2 *'), at(22, 9)), null);
  });

  describe('where clocks change', () => {
    const zone = process.env.TZ;
    afterEach(() => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });

    it('steps over an hour that does not exist', () => {
      process.env.TZ = 'America/New_York'; // 02:00 to 03:00 is skipped on 8 March 2026
      assert.deepEqual(previousRun(parseCron('30 2 * * *'), new Date(2026, 2, 8, 9)), new Date(2026, 2, 7, 2, 30));
    });
  });
});

describe('which sources are due', () => {
  const read = (id, when, status = 'ok', failures = 0) => ({ id, triedAt: when?.toISOString() ?? null, status, failures });
  const due = (now, sources) => dueSources({ schedule: daily, now, sources });

  it('reads everything at the scheduled minute', () => {
    assert.deepEqual(due(at(22, 3, 15, 20), [read('a', at(21, 3, 15)), read('b', at(21, 3, 16))]), { trigger: 'cron', only: ['a', 'b'] });
  });

  it('catches up when the scheduled time was slept through', () => {
    assert.deepEqual(due(at(22, 9), [read('a', at(20, 3, 15)), read('b', at(20, 3, 16))]), { trigger: 'catch-up', only: ['a', 'b'] });
  });

  it('reads a source that has never been read', () => {
    assert.deepEqual(due(at(22, 9), [read('a', at(22, 3, 15)), read('b', null, null)]), { trigger: 'catch-up', only: ['b'] });
  });

  it('leaves the sources alone for the rest of the day', () => {
    assert.equal(due(at(22, 23, 59), [read('a', at(22, 3, 15)), read('b', at(22, 9), 'empty'), read('c', at(22, 9), 'blocked')]), null);
  });

  it('tries a failed source again, waiting longer each time', () => {
    const tried = at(22, 9);
    const after = (minutes, failures) => due(new Date(tried.getTime() + minutes * MIN), [read('a', tried), read('b', tried, 'error', failures)]);
    assert.equal(after(14, 1), null);
    assert.deepEqual(after(15, 1), { trigger: 'retry', only: ['b'] });
    assert.equal(after(29, 2), null);
    assert.deepEqual(after(30, 2), { trigger: 'retry', only: ['b'] });
    assert.equal(after(6 * 60 - 1, 9), null);
    assert.deepEqual(after(6 * 60, 9), { trigger: 'retry', only: ['b'] });
  });
});

describe('keeping the readings fresh', () => {
  it('reads what is due, recovers from an offline start, and then rests', async () => {
    const db = seededDb();
    const web = { http: null };
    let clock = Date.now();
    const refresher = createRefresher({ db, schedule: daily, now: () => new Date(clock), scrape: (due) => runScrape(db, { ...due, http: web.http }) });
    const statuses = () => [...new Set(sourceStatuses(db).map((s) => s.status))];

    web.http = fakeWeb({ down: ['*'] }).http;
    const first = await refresher.check();
    assert.equal(first.status, 'failed');
    assert.deepEqual(statuses(), ['error']); // unreachable, not "blocked by robots.txt"
    assert.equal(await refresher.check(), null);

    web.http = fakeWeb().http;
    clock += 16 * MIN;
    const second = await refresher.check();
    assert.equal(second.results.length, SOURCES.length);
    assert.ok(!statuses().includes('error'));
    assert.equal(await refresher.check(), null);
    db.close();
  });

  it('retries only the source that failed', async () => {
    const db = seededDb();
    let web = fakeWeb({ down: ['chennaimetrorail.org'] });
    let clock = Date.now();
    const refresher = createRefresher({ db, schedule: daily, now: () => new Date(clock), scrape: (due) => runScrape(db, { ...due, http: web.http }) });
    assert.equal((await refresher.check()).status, 'partial');
    web = fakeWeb();
    clock += 16 * MIN;
    const retry = await refresher.check();
    assert.deepEqual(retry.results.map((r) => r.id), ['cmrl_official']);
    assert.ok(!web.requested.some((url) => url.includes('wikipedia')));
    db.close();
  });

  describe('when a pass was left unfinished', () => {
    const unfinished = (db, pid) => db.run("INSERT INTO scrape_runs (started_at, trigger, status, pid) VALUES (?, 'cron', 'running', ?)", new Date().toISOString(), pid);

    it('starts again at once if the process that ran it is gone', async () => {
      const db = seededDb();
      unfinished(db, spawnSync(process.execPath, ['--version']).pid);
      const outcome = await runScrape(db, { http: fakeWeb().http });
      assert.equal(outcome.status, 'ok');
      assert.equal(db.get('SELECT status FROM scrape_runs WHERE id = 1').status, 'abandoned');
      db.close();
    });

    it('leaves it alone while another process is still running it', async () => {
      const db = seededDb();
      unfinished(db, process.ppid);
      const outcome = await runScrape(db, { http: fakeWeb().http });
      assert.equal(outcome.skipped, true);
      db.close();
    });
  });
});
