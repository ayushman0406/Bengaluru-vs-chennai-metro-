import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { TOLERANCE_PCT, checkNote, crossCheck, newsSignal, parseCount, parseDayFirstDate, parseKm } from '../src/lib/parse.js';
import { articleHtml, matchCorridor, parseInfoboxTotals, parseLineTables } from '../src/scrapers/wikipedia.js';

const html = readFileSync(new URL('./fixtures/wiki-lines.html', import.meta.url), 'utf8');
const tables = parseLineTables(html);

describe('Wikipedia line tables', () => {
  it('keeps only tables with line, station and length columns', () => {
    assert.deepEqual(
      tables.map((t) => t.title),
      ['Phase 1 network', 'Phase 2'],
    );
  });

  it('expands rowspans so every section row carries its line name, and skips total rows', () => {
    const [phase1] = tables;
    assert.deepEqual(
      phase1.rows.map((r) => [r.lineKey, r.from, r.to, r.stations, r.km]),
      [
        ['purple', 'Baiyappanahalli', 'Mahatma Gandhi Road', 6, 6.7],
        ['purple', 'Mahatma Gandhi Road', 'Magadi Road', 6, 6.4],
        ['green', 'Sri Balagangadharanatha Swamiji Stn., Hosahalli', 'Kadabagere', 9, 12.5],
      ],
    );
  });

  it('sums a corridor over its section rows', () => {
    const purple = matchCorridor(tables, { table: 'Phase 1', rows: [{ line: 'Purple' }] });
    assert.equal(purple.km, 13.1);
    assert.equal(purple.stations, 12);
    assert.equal(purple.rows, 2);
  });

  it('counts a rowspanned length cell once, not once per row it spans', () => {
    const yellow = matchCorridor(tables, { table: 'Phase 2', rows: [{ line: 'Yellow' }] });
    assert.equal(yellow.km, 26.14); // 14.64 + 11.5, not 14.64 + 14.64 + 11.5
    assert.equal(yellow.stations, 27); // 11 + 6 + 10
  });

  it('matches terminals against either name of a renamed station', () => {
    const grey = matchCorridor(tables, { table: 'Phase 1', rows: [{ line: 'Green', from: 'Kadabagere', to: 'Hosahalli' }] });
    assert.equal(grey.km, 12.5);
    assert.equal(grey.stations, 9);
  });

  it('trusts a row only when it gives both a distance and a station count', () => {
    const red = matchCorridor(tables, { table: 'Phase 2', rows: [{ line: 'Red' }] });
    assert.equal(red.km, null);
    assert.equal(red.stations, null);
    assert.equal(red.reason, 'no wikitable row gave both a distance and a station count');
  });

  it('never reads a figure from a proposed-extensions table that pairs distance with cost', () => {
    const orange = matchCorridor(tables, { table: 'Proposed extensions', rows: [{ line: 'Orange' }] });
    assert.equal(orange.km, null);
    assert.match(orange.reason, /no line table titled/);
  });

  it('reports a matcher that no longer fits the page as unavailable instead of guessing', () => {
    assert.equal(matchCorridor(tables, { table: 'Phase 1', rows: [{ line: 'Blue' }] }).km, null);
    assert.equal(matchCorridor(tables, null).km, null);
  });

  it('reads operational network totals from the infobox', () => {
    const totals = parseInfoboxTotals(html);
    assert.equal(totals.km, 96.1);
    assert.equal(totals.stations, 52);
  });

  it('accepts the parse API JSON as well as the article page', () => {
    assert.equal(articleHtml(JSON.stringify({ parse: { text: { '*': '<p>v1</p>' } } })), '<p>v1</p>');
    assert.equal(articleHtml(JSON.stringify({ parse: { text: '<p>v2</p>' } })), '<p>v2</p>');
    assert.equal(articleHtml('<html>page</html>'), '<html>page</html>');
  });
});

describe('cross-check against the curated baseline', () => {
  it(`allows up to ${TOLERANCE_PCT}% and flags anything further apart as low confidence`, () => {
    assert.equal(crossCheck(105, 100).confidence, 'high');
    assert.equal(crossCheck(95, 100).confidence, 'high');
    assert.equal(crossCheck(105.01, 100).confidence, 'low');
    assert.equal(crossCheck(94.9, 100).confidence, 'low');
    assert.equal(crossCheck(24, 23).confidence, 'high'); // 4.3%
  });

  it('measures the gap against the baseline, not the scraped value', () => {
    const blue = crossCheck(29, 32);
    assert.equal(blue.confidence, 'low');
    assert.equal(blue.diffPct, 9.375);
    assert.equal(checkNote({ ...blue, value: 29, baseline: 32, unit: 'stations' }), '29 stations disagrees with curated baseline 32 by 9% — needs review');
  });

  it('never invents a comparison when either side is missing', () => {
    assert.deepEqual(crossCheck(17, null), { confidence: 'unchecked', diffPct: null });
    assert.deepEqual(crossCheck(null, 23.1), { confidence: 'unavailable', diffPct: null });
    assert.match(checkNote({ value: 17, baseline: null, confidence: 'unchecked', diffPct: null, unit: 'stations' }), /no figure to check it against — needs review$/);
  });
});

describe('text parsers', () => {
  it('reads lengths and counts without coercing junk to 0', () => {
    assert.equal(parseKm('6.70 km (4.16 mi)'), 6.7);
    assert.equal(parseKm('32.1'), null);
    assert.equal(parseKm('32.1', { unitless: true }), 32.1);
    assert.equal(parseKm('TBD'), null);
    assert.equal(parseCount('18'), 18);
    assert.equal(parseCount('TBD'), null);
    assert.equal(parseCount('₹3,000 crore'), null);
  });

  it('reads the day-first dates of the CMRL archive', () => {
    assert.equal(parseDayFirstDate('21/10/2026'), '2026-10-21');
    assert.equal(parseDayFirstDate('2/1/2024'), '2024-01-02');
    assert.equal(parseDayFirstDate('31.12.2021'), '2021-12-31');
    assert.equal(parseDayFirstDate('31/02/2024'), null);
  });

  it('tags headlines with delay keywords only', () => {
    assert.equal(newsSignal("Namma Metro's Blue Line deadline pushed again"), 'deadline');
    assert.equal(newsSignal('Blue Line Opening Delayed To 2027'), 'delay');
    assert.equal(newsSignal('Pink Line elevated stretch likely to open in September'), null);
  });
});
