import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { review } from '../src/lib/query.js';
import { findings } from '../src/lib/review.js';
import { runScrape } from '../src/scrapers/runner.js';
import { loadSeed } from '../src/seed/seed.js';
import { fakeWeb, fixture, november, seededDb } from './helpers.js';

const readAt = '2026-12-22T14:09:28.842Z';
const url = 'https://en.wikipedia.org/wiki/Namma_Metro';
const baseline = () => {
  const { seed, costs } = november();
  return { ...seed, phases: costs.phases };
};
const section = (over) => ({ metro: 'BLR', lineId: 'blr-pink', line: 'Pink', name: 'A – B', km: 7.5, stations: 6, opens: '2026-11-13', fetchedAt: readAt, url, ...over });
const total = (metric, value) => ({ metro: 'BLR', lineId: null, metric, value, confidence: 'high', fetchedAt: readAt, url });

describe('what a person has to decide', () => {
  it('is every difference between the sources and the page, openings first', async () => {
    const db = seededDb();
    await runScrape(db, { http: fakeWeb().http });
    assert.deepEqual(
      review(db).filter((f) => f.metro === 'BLR').map((f) => [f.id, f.page, f.source]),
      [
        ['blr-pink.opening.2026-11-13', null, '2026-11-13'],
        ['blr-pink.due', '2027-03', '2027-09'],
        ['blr-blue.due', '2028-03', '2028-12'],
        ['blr-blue.stations', 32, 29],
        ['blr-p3a.km', 35, 37],
        ['blr-p3.due', null, '2036'],
        ['blr-p3a.stations', null, 28],
        ['blr-p3a.due', null, '2038'],
      ],
    );
    db.close();
  });

  it('says each one in a sentence, with where it was read', async () => {
    const db = seededDb();
    await runScrape(db, { http: fakeWeb().http });
    const text = Object.fromEntries(review(db).map((f) => [f.id, f.text]));
    assert.equal(text['blr-pink.opening.2026-11-13'], 'Wikipedia lists a new stretch of Bengaluru’s Pink Line, Kalena Agrahara – Suddagunte Palya, opened on 13 November 2026: 7.5 km, 6 stations. This page does not have it yet.');
    assert.equal(text['blr-pink.due'], 'Wikipedia has Bengaluru’s Pink Line due in September 2027. This page says March 2027.');
    assert.equal(text['blr-blue.stations'], 'Wikipedia gives Bengaluru’s Blue Line 29 stations. This page says 32.');
    assert.equal(text['blr-p3a.stations'], 'Wikipedia gives Bengaluru’s Phase 3A (Sarjapura - Hebbal) 28 stations. This page has no figure.');
    assert.equal(text['blr-p3a.km'], 'Wikipedia puts Bengaluru’s Phase 3A (Sarjapura - Hebbal) at 37 km. This page says 35 km.');
    assert.equal(text['blr-p3.due'], 'Wikipedia has Bengaluru’s Phase 3 (Orange + Red Lines) due in 2036. This page has no date.');
    assert.ok(review(db).every((f) => f.url === 'https://en.wikipedia.org/wiki/Namma_Metro' || f.metro === 'MAA'));
    db.close();
  });
});

describe('a new opening', () => {
  const sum = (sections, metrics = []) => findings({ baseline: baseline(), sections, metrics });

  it('carries the network totals it explains, so they are one decision', () => {
    const [opening, ...rest] = sum([section()], [{ ...total('wiki_network_km', 103.6), confidence: 'low' }, { ...total('wiki_network_stations', 88), confidence: 'low' }]);
    assert.deepEqual(opening.network, { km: [96.1, 103.6], stations: [83, 88] });
    assert.deepEqual(rest, []);
  });

  it('is found even when it moves the network by less than the 5% tolerance', () => {
    const [opening] = sum([section({ name: 'B – C', km: 3.1, stations: 3 })], [total('wiki_network_km', 99.2), total('wiki_network_stations', 86)]);
    assert.deepEqual(opening.network, { km: [96.1, 99.2], stations: [83, 86] });
  });

  it('is not reported twice when the page dates it to the first passengers and the source to the ribbon', () => {
    const page = baseline();
    page.openings = [{ metro: 'BLR', corridorId: 'blr-pink', line: 'Pink Line', name: 'A – B', date: '2026-11-14', km: 7.5, stations: 6 }, ...page.openings];
    assert.deepEqual(findings({ baseline: page, metrics: [], sections: [section()] }), []);
  });

  it('is only a day that has passed: not a month, and not a date still to come', () => {
    assert.deepEqual(sum([section({ opens: '2026-11' }), section({ opens: '2027-01-15' }), section({ opens: null })]), []);
  });

  it('is left out when it is too old to move any figure on the page', () => {
    assert.deepEqual(sum([section({ lineId: 'blr-purple', line: 'Purple', opens: '2023-03-26' })]), []);
  });

  it('on a line the page does not know is still reported, by the name the source uses', () => {
    const [opening] = sum([section({ lineId: null, line: 'Orange', name: 'Kempapura – Hebbal' })]);
    assert.equal(opening.id, 'blr.opening.2026-11-13');
    assert.match(opening.text, /a new stretch of Bengaluru’s Orange line, Kempapura – Hebbal, opened on 13 November 2026/);
  });
});

describe('a figure kept after a check', () => {
  const kept = [{ id: 'blr-blue.stations', source: 29, page: 32, on: '2026-12-22', why: 'The project report counts 32.' }];
  const withKept = () => {
    const files = november();
    return { ...files, seed: { ...files.seed, kept } };
  };

  const blueLine = (db) => review(db).map((f) => f.id).filter((id) => id.startsWith('blr-blue'));

  it('is not raised again while the source says the same', async () => {
    const db = seededDb(withKept());
    await runScrape(db, { http: fakeWeb().http });
    assert.deepEqual(blueLine(db), ['blr-blue.due']);
    db.close();
  });

  it('comes back when the source changes', async () => {
    const db = seededDb(withKept());
    const html = fixture('wiki-dates.html').replace('<td>8</td><td>30.09 km', '<td>9</td><td>30.09 km');
    await runScrape(db, { http: fakeWeb({ blr: html }).http });
    assert.deepEqual(review(db).find((f) => f.id === 'blr-blue.stations')?.source, 30);
    db.close();
  });

  it('is read from the curated files, like the figures', async () => {
    const db = seededDb(withKept());
    await runScrape(db, { http: fakeWeb().http });
    loadSeed(db, november());
    assert.deepEqual(blueLine(db), ['blr-blue.due', 'blr-blue.stations']);
    loadSeed(db, withKept());
    assert.deepEqual(blueLine(db), ['blr-blue.due']);
    db.close();
  });
});
