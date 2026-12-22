import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import * as snapshot from '../src/data/overview.js';

const realFetch = globalThis.fetch;
afterEach(() => (globalThis.fetch = realFetch));

let served = 0;
/** A fresh page load whose API answers with the page's own figures, changed as told; null is no API at all.
    The changes are made to whatever overview.js holds, so accepting a new figure never breaks a test. */
async function load(change = () => {}) {
  const answer = { current: null };
  const set = (edit) => {
    if (edit === null) return (answer.current = null);
    const body = { ...structuredClone({ ...snapshot }), SCRAPED_LABEL: '22 Dec 2026, 7:39 pm', REVIEW: [] };
    edit(body);
    return (answer.current = body);
  };
  set(change);
  globalThis.fetch = async () => {
    if (!answer.current) throw new TypeError('fetch failed');
    return Response.json(answer.current);
  };
  const live = await import(`../src/data/live.js?load=${(served += 1)}`);
  await live.loadLiveOverview();
  return { live, serve: set };
}

describe('which figures the page shows', () => {
  it('is the API’s when it has read its sources', async () => {
    const longer = snapshot.CITIES.BLR.openKm + 10;
    const { live } = await load((api) => (api.CITIES.BLR.openKm = longer));
    assert.deepEqual([live.DATA_SOURCE, live.CITIES.BLR.openKm], ['api', longer]);
  });

  it('is its own when there is no API, or it has read nothing yet', async () => {
    for (const change of [null, (api) => (api.SCRAPED_LABEL = null)]) {
      const { live } = await load(change);
      assert.deepEqual([live.DATA_SOURCE, live.CITIES.BLR.openKm, live.REVIEW], ['snapshot', snapshot.CITIES.BLR.openKm, []]);
    }
  });

  it('is its own when the API’s are older', async () => {
    const { live } = await load((api) => (api.UPDATED_AT = '2020-01-01'));
    assert.equal(live.DATA_SOURCE, 'snapshot');
  });

  it('is its own when any part of the answer would not draw', async () => {
    const broken = {
      'a city without a length': (api) => delete api.CITIES.BLR.openKm,
      'a round without a side': (api) => delete api.ROUNDS[2].blr.label,
      'a corridor without a name': (api) => delete api.CORRIDORS[4].name,
      'a number that is a word': (api) => (api.CITIES.MAA.stations = 'fifty-two'),
      'a score that is missing': (api) => delete api.SCORE.rounds,
      'a corridor that is missing': (api) => api.CORRIDORS.pop(),
    };
    for (const [what, change] of Object.entries(broken)) {
      const { live } = await load(change);
      assert.equal(live.DATA_SOURCE, 'snapshot', what);
    }
  });

  it('may have a figure missing on either side', async () => {
    const { live } = await load((api) => {
      api.CITIES.MAA.openKm = null;
      api.CORRIDORS.find((c) => c.opened === null).opened = '2027-01';
    });
    assert.deepEqual([live.DATA_SOURCE, live.CITIES.MAA.openKm], ['api', null]);
  });
});

describe('noticing new figures while the page is open', () => {
  it('says when they were checked, once a figure has changed', async () => {
    const { live, serve } = await load();
    assert.equal(await live.newFigures(), null);
    serve((api) => {
      api.UPDATED_AT = '2099-01-01';
      api.CITIES.BLR.openKm += 10;
    });
    assert.equal(await live.newFigures(), '2099-01-01');
  });

  it('is not moved by another reading of the sources that changed nothing', async () => {
    const { live, serve } = await load();
    serve((api) => {
      api.SCRAPED_LABEL = '23 Dec 2026, 3:15 am';
      api.CORRIDORS[3].scrape = [{ field: 'km', value: '21 km', status: 'review', note: '' }];
      api.PHASES[0].costPerKm += 1; // the API rounds a different length
    });
    assert.equal(await live.newFigures(), null);
  });

  it('works from the page’s own figures too, once the API is ready', async () => {
    const { live, serve } = await load((api) => (api.SCRAPED_LABEL = null));
    assert.equal(live.API_FOUND, true);
    serve(() => {});
    assert.equal(await live.newFigures(), null);
    serve((api) => (api.CORRIDORS.find((c) => c.id === 'blr-pink').expected = '2099-12'));
    assert.equal(await live.newFigures(), snapshot.UPDATED_AT);
  });

  it('is quiet when the API goes away, and never looks where there was none', async () => {
    const { live, serve } = await load();
    serve(null);
    assert.equal(await live.newFigures(), null);
    assert.equal((await load(null)).live.API_FOUND, false);
  });
});
