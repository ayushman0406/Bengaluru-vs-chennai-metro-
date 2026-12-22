import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { overview, review } from '../src/lib/query.js';
import { run } from '../src/review.js';
import { runScrape } from '../src/scrapers/runner.js';
import { NOVEMBER, fakeWeb, seededDb } from './helpers.js';

const PINK = 'blr-pink.opening.2026-11-13';

/** `npm run review` with the given words after it, on the November page and the December articles. */
async function terminal({ scraped = true, maa } = {}) {
  const db = seededDb();
  if (scraped) await runScrape(db, { http: fakeWeb({ maa }).http });
  const disk = { text: NOVEMBER, kept: [], saves: 0 };
  const files = { read: () => ({ text: disk.text, kept: disk.kept }), save: async (next) => Object.assign(disk, next, { saves: disk.saves + 1 }) };
  const type = async (...words) => {
    const lines = [];
    const code = await run(words, { db, files, print: (line = '') => lines.push(line) });
    return { code, out: lines.join('\n') };
  };
  return { db, disk, type };
}

describe('npm run review', () => {
  it('lists what is waiting: a name to type, a sentence, where it was read, and what to do', async () => {
    const { db, type } = await terminal();
    const { code, out } = await type();
    assert.equal(code, 0);
    assert.ok(out.includes(`${PINK}\n  Wikipedia lists a new stretch of Bengaluru’s Pink Line`));
    assert.match(out, /Accepting it also takes the network from 96\.1 to 103\.6 km and from 83 to 88 stations\./);
    assert.match(out, /https:\/\/en\.wikipedia\.org\/wiki\/Namma_Metro/);
    assert.match(out, /npm run review -- accept blr-pink\.opening\.2026-11-13/);
    assert.match(out, /npm run review -- keep .* --why/);
    db.close();
  });

  it('says so when the sources have not been read', async () => {
    const { db, type } = await terminal({ scraped: false });
    assert.match((await type()).out, /have not been read yet.*npm run scrape/s);
    db.close();
  });

  it('says so when nothing is waiting', async () => {
    const { db, type } = await terminal({ maa: '<html></html>' });
    await type('keep', ...review(db).map((f) => f.id), '--why', 'Checked.');
    const { code, out } = await type();
    assert.equal(code, 0);
    assert.match(out, /Nothing is waiting/);
    db.close();
  });
});

describe('npm run review -- accept', () => {
  it('writes the page, lists what changed, and the API serves it at once', async () => {
    const { db, disk, type } = await terminal();
    const { code, out } = await type('accept', PINK);
    assert.equal(code, 0);
    assert.match(disk.text, /openKm: 103\.6,/);
    assert.match(out, /CITIES\.BLR\.openKm +96\.1 → 103\.6/);
    assert.match(out, /The score stays 3–3\./);
    assert.equal(overview(db).CITIES.BLR.openKm, 103.6);
    assert.ok(!review(db).some((f) => f.id === PINK));
    db.close();
  });

  it('takes a corrected value and the page it came from', async () => {
    const { db, disk, type } = await terminal();
    await type('accept', 'blr-pink.due=2027-05', '--source', 'https://example.org/report');
    assert.match(disk.text, /expected: '2027-05',/);
    assert.match(disk.text, /source: 'https:\/\/example\.org\/report',/);
    db.close();
  });
});

describe('npm run review -- keep', () => {
  it('records the reason and leaves the page alone', async () => {
    const { db, disk, type } = await terminal();
    const { code } = await type('keep', 'blr-blue.due', 'blr-blue.stations', '--why', 'BMRCL has not changed them.');
    assert.equal(code, 0);
    assert.equal(disk.text, NOVEMBER);
    assert.deepEqual(disk.kept.map((k) => [k.id, k.why]), [['blr-blue.due', 'BMRCL has not changed them.'], ['blr-blue.stations', 'BMRCL has not changed them.']]);
    assert.ok(!review(db).some((f) => f.lineId === 'blr-blue'));
    db.close();
  });
});

describe('a mistake at the terminal', () => {
  const mistakes = [
    [['accept', 'blr-pink.length'], /no difference called "blr-pink\.length"/],
    [['accept'], /Name at least one/],
    [['keep', 'blr-blue.due'], /npm run review -- keep blr-blue\.due --why/],
    [['approve', PINK], /accept.*keep/s],
    [['accept', PINK, '--force'], /--force/],
  ];
  for (const [words, message] of mistakes) {
    it(`"${words.join(' ')}" explains itself and changes nothing`, async () => {
      const { db, disk, type } = await terminal();
      const { code, out } = await type(...words);
      assert.equal(code, 1);
      assert.match(out, message);
      assert.equal(disk.saves, 0);
      db.close();
    });
  }
});
