import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { whileInView } from '../src/lib/watch.js';

const MINUTE = 60_000;

/** A stand-in for the document: something that can be hidden and shown. */
class Page extends EventTarget {
  visibilityState = 'visible';
  turn(state) {
    this.visibilityState = state;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

describe('asking for new figures while the page is open', () => {
  let page;
  let asked;
  let answer;
  let stop;

  beforeEach(() => {
    mock.timers.enable({ apis: ['setInterval', 'Date'], now: 0 });
    page = new Page();
    asked = 0;
    answer = null;
    stop = whileInView(
      async () => {
        asked += 1;
        return answer;
      },
      { every: 10 * MINUTE, atMost: MINUTE, page },
    );
  });
  afterEach(() => {
    stop();
    mock.timers.reset();
  });

  it('waits its turn: the page has only just loaded its figures', () => {
    mock.timers.tick(9 * MINUTE);
    assert.equal(asked, 0);
    mock.timers.tick(MINUTE);
    assert.equal(asked, 1);
    mock.timers.tick(20 * MINUTE);
    assert.equal(asked, 3);
  });

  it('asks nothing while nobody is looking, and at once when they come back', () => {
    page.turn('hidden');
    mock.timers.tick(45 * MINUTE);
    assert.equal(asked, 0);
    page.turn('visible');
    assert.equal(asked, 1);
  });

  it('is not hurried by someone switching tabs back and forth', () => {
    mock.timers.tick(2 * MINUTE);
    for (let i = 0; i < 20; i += 1) {
      page.turn('hidden');
      mock.timers.tick(1000);
      page.turn('visible');
    }
    assert.equal(asked, 1);
  });

  it('stops once it has an answer', async () => {
    answer = '2026-12-22';
    mock.timers.tick(10 * MINUTE);
    await Promise.resolve();
    await Promise.resolve();
    mock.timers.tick(30 * MINUTE);
    page.turn('hidden');
    page.turn('visible');
    assert.equal(asked, 1);
  });

  it('stops when the page is done with it', () => {
    stop();
    mock.timers.tick(30 * MINUTE);
    page.turn('hidden');
    page.turn('visible');
    assert.equal(asked, 0);
  });
});
