import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decide, differences, recompute } from '../src/seed/accept.js';
import { importText } from '../src/seed/generate.js';
import { runScrape } from '../src/scrapers/runner.js';
import { NOVEMBER, fakeWeb, seededDb } from './helpers.js';

const PINK = 'blr-pink.opening.2026-11-13';
const ON = '2026-12-22';

/** One scrape of the December articles, then the given decisions against the November figures. */
async function review(decisions, { text = NOVEMBER, kept = [] } = {}) {
  const db = seededDb();
  await runScrape(db, { http: fakeWeb().http });
  db.run('UPDATE snapshots SET fetched_at = ?', `${ON}T14:09:28.000Z`);
  try {
    const result = await decide({ db, text, kept, ...decisions });
    return { ...result, page: await importText(result.text) };
  } finally {
    db.close();
  }
}
const by = (list, id) => list.find((x) => x.id === id);

describe('accepting a new opening', () => {
  it('writes the opening, the network it changes and every figure that follows', async () => {
    const { page } = await review({ accept: [PINK] });
    assert.deepEqual(page.OPENINGS[0], { metro: 'BLR', line: 'Pink Line', name: 'Kalena Agrahara – Suddagunte Palya', date: '2026-11-13', stations: 6, km: 7.5, source: 'https://en.wikipedia.org/wiki/Namma_Metro' });
    assert.deepEqual([page.CITIES.BLR.openKm, page.CITIES.BLR.stations], [103.6, 88]);
    assert.equal(by(page.CORRIDORS, 'blr-pink').status, 'Partly operational');
    assert.equal(by(page.CORRIDORS, 'blr-pink').opened, null);
    assert.deepEqual(by(page.ROUNDS, 'network').blr, { value: 103.6, label: '103.6 km' });
    assert.deepEqual(by(page.ROUNDS, 'delivered').blr, { value: 47, label: '47.0%' });
  });

  it('moves the page to the day the sources were read, so its two-year window moves too', async () => {
    const { page } = await review({ accept: [PINK] });
    assert.deepEqual([page.UPDATED_AT, page.UPDATED_LABEL], ['2026-12-22', '22 Dec 2026']);
    // 19.15 km in August 2025 and 7.5 km now; the 3.14 km of November 2024 is more than two years ago.
    assert.deepEqual(by(page.ROUNDS, 'opened24').blr, { value: 26.7, label: '26.7 km' });
    assert.match(by(page.ROUNDS, 'opened24').note, /between 22 December 2024 and 22 December 2026/);
    assert.match(page.SCRAPED_LABEL, /^22 Dec 2026, /);
    assert.match(page.RULES[1], /compared with their sources again on 22 December 2026/);
  });

  it('takes a corrected date from the person deciding', async () => {
    const { page } = await review({ accept: [`${PINK}=2026-11-14`] });
    assert.equal(page.OPENINGS[0].date, '2026-11-14');
    assert.match(by(page.CORRIDORS, 'blr-pink').note, /Kalena Agrahara – Suddagunte Palya \(7\.5 km, 6 stations\) opened on 14 November 2026\.$/);
  });

  it('changes nothing it was not asked to', async () => {
    const { changes } = await review({ accept: [PINK] });
    const paths = changes.map((c) => c.path);
    assert.ok(paths.includes('CITIES.BLR.openKm') && paths.includes('OPENINGS'));
    for (const path of paths) assert.match(path, /^(UPDATED_|SCRAPED_LABEL|SOURCES\.|RULES|NEXT_ROUND|OPENINGS|CITIES\.BLR\.|COMBINED\.opened24mKm|ROUNDS\.(network|stations|opened24|delivered)\.|CORRIDORS\.blr-pink\.(status|note))/);
    assert.ok(!paths.some((p) => /^(CITIES\.MAA|CORRIDORS\.maa|ROUNDS\.\w+\.maa|PHASES|SCORE)/.test(p)), 'no Chennai figure moves');
  });

  it('leaves the comments and the untouched lines of the file exactly as they were', async () => {
    const { text } = await review({ accept: [PINK] });
    const now = new Set(text.split('\n'));
    const gone = NOVEMBER.split('\n').filter((line) => !now.has(line));
    for (const line of gone) assert.match(line, /UPDATED_|SCRAPED_LABEL|openKm|stations: 83|status|detail|url|Pink|opened24mKm|value:|note: 'Openings between|BLR: \[|MAA: \[|deadline|elevated half|over budget|Delivery is within|Phase 2 is reported|Phase 1 ran/, line);
    assert.ok(text.includes("// first passenger service (Wikipedia infobox)"));
  });
});

describe('accepting a moved due date', () => {
  it('works out the delay, the averages and the round again', async () => {
    const { page } = await review({ accept: ['blr-pink.due'] });
    const pink = by(page.CORRIDORS, 'blr-pink');
    assert.deepEqual([pink.expected, pink.delayMonths, pink.delayLabel], ['2027-09', 81, '6 yr 9 mo']);
    assert.deepEqual(by(page.ROUNDS, 'worstDelay').blr, { value: 81, label: '81 mo' });
    assert.deepEqual([page.CITIES.BLR.delayMonths, page.CITIES.BLR.yearsLate], [270, 22.5]);
    assert.match(pink.note, /Due date changed from March 2027 to September 2027 on 22 December 2026, from Wikipedia\.$/);
  });

  it('takes a corrected month, with the page it was found on', async () => {
    const { page } = await review({ accept: ['blr-pink.due=2027-05'], source: 'https://example.org/report' });
    const pink = by(page.CORRIDORS, 'blr-pink');
    assert.deepEqual([pink.expected, pink.source], ['2027-05', 'https://example.org/report']);
    assert.match(pink.note, /from March 2027 to May 2027 on 22 December 2026, from example\.org\.$/);
  });

  it('will not turn a bare year into a month', async () => {
    await assert.rejects(review({ accept: ['blr-p3.due'] }), /only the year 2036.*blr-p3\.due=2036-MM/s);
  });
});

describe('accepting a figure the page lacked', () => {
  it('fills it in and takes it off the list of missing figures', async () => {
    const { page } = await review({ accept: ['blr-p3a.stations'] });
    assert.equal(by(page.CORRIDORS, 'blr-p3a').plannedStations, 28);
    assert.deepEqual(page.GAPS.find((g) => g.name.startsWith('Phase 3A')).missing, ['original_completion_date']);
    assert.match(by(page.CORRIDORS, 'blr-p3a').note, /Station count of 28 added on 22 December 2026, from Wikipedia\.$/);
  });
});

describe('keeping the figure on the page', () => {
  const everything = ['blr-pink.due', 'blr-blue.due', 'blr-blue.stations', 'blr-p3a.km', 'blr-p3.due', 'blr-p3a.stations', 'blr-p3a.due'];

  it('records what was kept, against what, when and why, and leaves the page alone', async () => {
    const { text, kept } = await review({ keep: ['blr-blue.due'], why: 'BMRCL still gives March 2028.' });
    assert.equal(text, NOVEMBER);
    assert.deepEqual(kept, [{ id: 'blr-blue.due', page: '2028-03', source: '2028-12', on: '2026-12-22', why: 'BMRCL still gives March 2028.' }]);
  });

  it('replaces an earlier decision about the same figure', async () => {
    const { kept } = await review({ keep: ['blr-blue.stations'], why: 'Again.' }, { kept: [{ id: 'blr-blue.stations', page: 32, source: 30, on: '2026-01-01', why: 'Before.' }] });
    assert.deepEqual(kept.map((k) => [k.source, k.why]), [[29, 'Again.']]);
  });

  it('dates the page to that day once nothing is left to decide', async () => {
    const db = seededDb();
    await runScrape(db, { http: fakeWeb({ maa: '<html></html>' }).http });
    db.run('UPDATE snapshots SET fetched_at = ?', `${ON}T14:09:28.000Z`);
    const part = await decide({ db, text: NOVEMBER, kept: [], keep: everything, why: 'Checked.' });
    assert.equal(part.text, NOVEMBER);
    const all = await decide({ db, text: NOVEMBER, kept: [], keep: [...everything, PINK], why: 'Checked.' });
    assert.equal((await importText(all.text)).UPDATED_AT, '2026-12-22');
    assert.equal((await importText(all.text)).CITIES.BLR.openKm, 96.1);
    db.close();
  });
});

describe('mistakes', () => {
  it('names a difference that does not exist, and changes nothing', async () => {
    await assert.rejects(review({ accept: ['blr-pink.length'] }), /no difference called "blr-pink\.length"/);
  });

  it('asks for the reason a figure is kept', async () => {
    await assert.rejects(review({ keep: ['blr-blue.due'] }), /why/);
  });

  it('refuses a figure of the wrong kind', async () => {
    await assert.rejects(review({ accept: ['blr-blue.stations=twenty'] }), /blr-blue\.stations.*whole number/);
    await assert.rejects(review({ accept: [`${PINK}=2026-11`] }), /YYYY-MM-DD/);
  });
});

describe('working out the rest after a figure is changed by hand', () => {
  it('follows one edited figure everywhere it is used', async () => {
    const edited = NOVEMBER.replace('openKm: 96.1,', 'openKm: 103.6,');
    const text = await recompute(edited);
    const page = await importText(text);
    assert.equal(by(page.ROUNDS, 'network').blr.label, '103.6 km');
    assert.equal(by(page.ROUNDS, 'delivered').blr.label, '47.0%');
  });

  it('leaves a file that already agrees with itself untouched', async () => {
    const once = await recompute(NOVEMBER);
    assert.ok(once.includes('export const CITIES'));
    assert.equal(await recompute(once), once);
    assert.deepEqual(differences(await importText(NOVEMBER), await importText(once)).map((c) => c.path.split('.')[0]).filter((name) => name !== 'NEXT_ROUND'), []);
  });
});
