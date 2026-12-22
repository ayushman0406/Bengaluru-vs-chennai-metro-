import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { overview } from '../src/lib/query.js';
import { runScrape } from '../src/scrapers/runner.js';
import { fakeWeb, fixture, november, seededDb } from './helpers.js';

const READ = '2026-12-22T14:09:28.000Z';

/** A database whose sources were all read on 22 December 2026. */
async function december(files) {
  const db = seededDb(files);
  await runScrape(db, { http: fakeWeb().http });
  db.run('UPDATE snapshots SET fetched_at = ?', READ);
  db.run('UPDATE scrape_runs SET started_at = ?, finished_at = ?', READ, READ);
  return db;
}

describe('what the page is told about its sources', () => {
  it('is when they were last read, which a pass that reached nobody does not change', async () => {
    const db = await december();
    await runScrape(db, { http: fakeWeb({ down: ['*'] }).http });
    assert.equal(overview(db).SCRAPED_LABEL, '22 Dec 2026, 7:39 pm');
    db.close();
  });

  it('is nothing while they have never been read', async () => {
    const db = seededDb();
    await runScrape(db, { http: fakeWeb({ down: ['*'] }).http });
    const page = overview(db);
    assert.equal(page.SCRAPED_LABEL, null);
    assert.equal(page.READING, null);
    db.close();
  });

  it('is every difference still waiting for a person, in words, with its source', async () => {
    const db = await december();
    const { REVIEW } = overview(db);
    assert.deepEqual(REVIEW[0], {
      id: 'blr-pink.opening.2026-11-13',
      metro: 'BLR',
      by: 'Wikipedia',
      text: 'Wikipedia lists a new stretch of Bengaluru’s Pink Line, Kalena Agrahara – Suddagunte Palya, opened on 13 November 2026: 7.5 km, 6 stations. This page does not have it yet.',
      url: 'https://en.wikipedia.org/wiki/Namma_Metro',
    });
    db.close();
  });

  it('counts what agrees, what is waiting and what was kept', async () => {
    const files = november();
    const kept = [{ id: 'blr-blue.stations', source: 29, page: 32, on: '2026-12-22', why: 'The project report counts 32.' }];
    const db = await december({ ...files, seed: { ...files.seed, kept } });
    const page = overview(db);
    assert.match(page.READING, /^The sources were last read on 22 Dec 2026, 7:39 pm\./);
    assert.match(page.READING, new RegExp(`\\b${page.REVIEW.length} differences are waiting for a person to check`));
    assert.match(page.READING, /\b1 was checked and the figure here kept/);
    assert.ok(page.REVIEW.every((r) => r.text.startsWith(r.by)));
    db.close();
  });

  it('writes a date that disagrees as a date', async () => {
    const db = await december();
    const pink = overview(db).CORRIDORS.find((c) => c.id === 'blr-pink');
    assert.deepEqual(pink.scrape.map((f) => [f.field, f.value, f.status]), [['completes', 'September 2027', 'review']]);
    db.close();
  });
});

describe('what a pass says when it is done', () => {
  it('is only what is new since the pass before', async () => {
    const db = seededDb();
    const pass = async (web) => (await runScrape(db, { http: fakeWeb(web).http })).fresh.map((f) => [f.id, f.source]);
    assert.deepEqual((await pass())[0], ['blr-pink.opening.2026-11-13', '2026-11-13']);
    assert.deepEqual(await pass(), []);
    const oneMoreStation = fixture('wiki-dates.html').replace('<td>8</td><td>30.09 km', '<td>9</td><td>30.09 km');
    assert.deepEqual(await pass({ blr: oneMoreStation }), [['blr-blue.stations', 30]]);
    db.close();
  });
});

describe('GET /api/review', () => {
  let db;
  let server;
  before(async () => {
    db = await december();
    server = createServer(createApp({ db, adminToken: 'secret', scrape: async () => null }));
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  });
  after(() => {
    server.close();
    db.close();
  });

  it('gives what is waiting, what was kept, and when the sources were read', async () => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/review`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.readAt, READ);
    assert.deepEqual([body.waiting[0].id, body.waiting[0].network], ['blr-pink.opening.2026-11-13', { km: [96.1, 103.6], stations: [83, 88] }]);
    assert.deepEqual(body.kept, []);
  });
});
