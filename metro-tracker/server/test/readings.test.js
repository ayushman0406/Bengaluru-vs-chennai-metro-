import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { crossCheckDate, dateNote } from '../src/lib/parse.js';
import { latestMetrics, latestSections } from '../src/lib/query.js';
import { runScrape } from '../src/scrapers/runner.js';
import { loadSeed } from '../src/seed/seed.js';
import { fakeWeb, november, seededDb } from './helpers.js';

describe('checking a date against the page', () => {
  it('agrees within the month the page states', () => {
    assert.equal(crossCheckDate('2025-08-11', '2025-08'), 'high');
    assert.equal(crossCheckDate('2028-03', '2028-03'), 'high');
    assert.equal(crossCheckDate('2028-12', '2028-03'), 'low');
  });

  it('compares a bare year only with the year', () => {
    assert.equal(crossCheckDate('2028', '2028-03'), 'high');
    assert.equal(crossCheckDate('2029', '2028-03'), 'low');
  });

  it('never fills in a side that is missing', () => {
    assert.equal(crossCheckDate('2036', null), 'unchecked');
    assert.equal(crossCheckDate(null, '2028-12'), 'unavailable');
  });

  it('says what differs in words', () => {
    assert.equal(dateNote({ when: '2028-12', baseline: '2028-03', confidence: 'low' }), 'December 2028 differs from the curated baseline, March 2028 — needs review');
    assert.equal(dateNote({ when: '2036', baseline: null, confidence: 'unchecked' }), '2036, but the curated baseline has no date to check it against — needs review');
  });
});

describe('what a scrape records', () => {
  it('keeps every section with its date, tied to the corridor it belongs to', async () => {
    const db = seededDb();
    await runScrape(db, { http: fakeWeb().http });
    const sections = latestSections(db).filter((s) => s.metro === 'BLR');
    const pink = sections.filter((s) => s.line === 'Pink');
    assert.deepEqual(
      pink.map((s) => [s.lineId, s.name, s.km, s.stations, s.opens]),
      [
        ['blr-pink', 'Kalena Agrahara – Suddagunte Palya', 7.5, 6, '2026-11-13'],
        ['blr-pink', 'Suddagunte Palya – Nagawara', 13.75, 12, '2027-09'],
      ],
    );
    // Extensions outside a corridor's curated scope still belong to their line; a stretch the page does not track belongs to none.
    assert.equal(sections.find((s) => s.name.startsWith('Nagasandra')).lineId, 'blr-green');
    assert.equal(sections.find((s) => s.name === 'Kadabagere – Tavarekere').lineId, null);
    db.close();
  });

  it('dates each corridor and checks the date against the page', async () => {
    const db = seededDb();
    await runScrape(db, { http: fakeWeb().http });
    const date = (id) => latestMetrics(db).find((m) => m.lineId === id && m.metric === 'wiki_completes');
    assert.deepEqual([date('blr-blue').value, date('blr-blue').baseline, date('blr-blue').confidence], ['2028-12', '2028-03', 'low']);
    assert.deepEqual([date('blr-yellow').value, date('blr-yellow').confidence], ['2025-08-11', 'high']);
    assert.deepEqual([date('blr-p3').value, date('blr-p3').baseline, date('blr-p3').confidence], ['2036', null, 'unchecked']);
    assert.deepEqual([date('maa-yellow').value, date('maa-yellow').confidence], [null, 'unavailable']);
    db.close();
  });

  it('stops flagging a figure as soon as the page is corrected, without another scrape', async () => {
    const db = seededDb();
    await runScrape(db, { http: fakeWeb().http });
    const network = () => latestMetrics(db).find((m) => m.metro === 'BLR' && m.metric === 'wiki_network_km');
    assert.deepEqual([network().value, network().baseline, network().confidence], [103.6, 96.1, 'low']);
    const files = november();
    files.seed.metros.find((m) => m.code === 'BLR').networkKm = 103.6;
    loadSeed(db, files);
    assert.deepEqual([network().value, network().baseline, network().confidence], [103.6, 103.6, 'high']);
    db.close();
  });
});
