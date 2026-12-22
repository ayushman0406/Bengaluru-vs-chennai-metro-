import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { parseWhen } from '../src/lib/parse.js';
import { matchCorridor, parseLineTables } from '../src/scrapers/wikipedia.js';
import { WIKIPEDIA_ROWS } from '../src/seed/overrides.js';

const fixture = (name) => parseLineTables(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const tables = fixture('wiki-dates.html');
const corridor = (id) => matchCorridor(tables, WIKIPEDIA_ROWS[id]);

describe('dates as a source writes them', () => {
  it('keeps only as much of a date as the source gives', () => {
    assert.equal(parseWhen('13 November 2026'), '2026-11-13');
    assert.equal(parseWhen('September 2027'), '2027-09');
    assert.equal(parseWhen('2036'), '2036');
    assert.equal(parseWhen('December 2027[12]'), '2027-12');
  });

  it('reads nothing from a status, a season or a date it cannot be sure of', () => {
    for (const text of ['Under construction', 'Proposed', 'TBD', 'mid-2027', 'Q1 2028', '2027-28', '31 February 2027', '', null]) assert.equal(parseWhen(text), null, String(text));
  });
});

describe('opening dates in the line tables', () => {
  it('gives every section its own date, shared cells included', () => {
    const rows = tables[0].rows.filter((r) => ['pink', 'blue'].includes(r.lineKey));
    assert.deepEqual(
      rows.map((r) => [r.from, r.when]),
      [
        ['Kalena Agrahara', '2026-11-13'],
        ['Suddagunte Palya', '2027-09'],
        ['Central Silk Board', '2027-12'],
        ['Krishnarajapura', '2028-12'],
        ['Hebbala', '2028-12'],
      ],
    );
  });

  it('dates a corridor by the last of its sections', () => {
    assert.equal(corridor('blr-pink').completes, '2027-09');
    assert.equal(corridor('blr-blue').completes, '2028-12');
    assert.equal(corridor('blr-yellow').completes, '2025-08-11');
  });

  it('leaves a corridor undated while any section has no date', () => {
    const yellow = matchCorridor(fixture('wiki-lines.html'), { table: 'Phase 2', rows: [{ line: 'Yellow' }] });
    assert.equal(yellow.km, 26.14);
    assert.equal(yellow.completes, null);
  });

  it('reads dates only from an opening-date column', () => {
    assert.equal(tables.find((t) => t.title === 'Namma Metro').rows[0].when, null);
  });
});

describe('corridor matchers against the article as it stands', () => {
  it('finds Phase 3 now that its southern terminal carries two names', () => {
    const p3 = corridor('blr-p3');
    assert.deepEqual([p3.km, p3.stations, p3.completes], [44.65, 31, '2036']);
  });

  it('finds every Bengaluru corridor in the Phase 2 and Phase 3 tables', () => {
    for (const id of ['blr-yellow', 'blr-pink', 'blr-blue', 'blr-p3', 'blr-p3a']) assert.ok(corridor(id).km > 0, `${id}: ${corridor(id).reason}`);
  });
});
