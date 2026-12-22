import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { laidOut, parsePlace, placeAt, scrollFor, sectionOf } from '../src/lib/place.js';

const stack = (heights) => heights.map((height, i) => ({ top: heights.slice(0, i).reduce((s, h) => s + h, 0), height }));
// The page's nine parts on a phone held upright, where each round is pinned, and on its side, where none is.
const UPRIGHT = { view: 844, parts: stack([844, 844, 16205, 1302, 1444, 2110, 2480, 5120, 780]) };
const SIDEWAYS = { view: 390, parts: stack([560, 560, 4480, 1086, 1550, 1905, 1555, 4211, 637]) };

const middle = (y, page) => placeAt(page.parts, y + page.view / 2);
const turn = (y, from, to) => scrollFor(middle(y, from), to.parts, to.view);

describe('keeping the reader’s place', () => {
  it('moves nothing while the page keeps its shape', () => {
    for (let y = 0; y < 30_000; y += 777) assert.ok(Math.abs(turn(y, UPRIGHT, UPRIGHT) - y) < 0.01, `at ${y}`);
  });

  it('keeps the same part in the middle of the screen, as far through it, when the phone is turned', () => {
    for (let y = 500; y < 30_000; y += 777) {
      const [was, is] = [middle(y, UPRIGHT), middle(turn(y, UPRIGHT, SIDEWAYS), SIDEWAYS)];
      assert.equal(was.part, UPRIGHT.parts.findIndex((p) => y + UPRIGHT.view / 2 < p.top + p.height), `at ${y}`);
      assert.equal(is.part, was.part, `at ${y}`);
      assert.ok(Math.abs(is.through - was.through) < 0.001, `at ${y}`);
    }
  });

  it('stays on the same round, though a pinned round is 3.6 times as long', () => {
    const round = (y, page) => Math.floor(((y + page.view / 2 - page.parts[2].top) / page.parts[2].height) * 8);
    for (let r = 0; r < 8; r += 1) {
      const y = UPRIGHT.parts[2].top + (r + 0.5) * (16205 / 8) - UPRIGHT.view / 2;
      assert.equal(round(turn(y, UPRIGHT, SIDEWAYS), SIDEWAYS), r);
    }
  });

  it('keeps the top at the top', () => {
    assert.equal(scrollFor({ part: 0, through: 0 }, SIDEWAYS.parts, SIDEWAYS.view), 0);
    assert.equal(scrollFor({ part: 1, through: 0 }, SIDEWAYS.parts, SIDEWAYS.view), 560 - 195);
  });

  it('measures where an element is laid out, not where an animation has it', () => {
    globalThis.scrollY = 5200;
    const page = { offsetTop: 0, offsetHeight: 30_000, offsetParent: null };
    const hero = { offsetTop: 12, offsetHeight: 900, offsetParent: page };
    // The city's name, 270 px down its own exit, on a page scrolled to 5,200.
    const name = { offsetTop: 83, offsetHeight: 90, offsetParent: hero, getBoundingClientRect: () => ({ top: 95 + 270 - 5200, bottom: 185 + 270 - 5200 }) };
    assert.deepEqual(laidOut(name), { top: 95, bottom: 185 });
    delete globalThis.scrollY;
  });

  it('reads the section out of a link, and finds none in a mangled one', () => {
    assert.equal(sectionOf('#method'), 'method');
    assert.equal(sectionOf('#the%20rules'), 'the rules');
    for (const hash of ['', '#', '#%', '#method%', '#%E0%A4%A']) assert.equal(sectionOf(hash), '', hash);
  });

  it('knows a place it wrote down, and nothing else', () => {
    const place = { part: 5, through: 0.33 };
    assert.deepEqual(parsePlace(JSON.stringify(place), 9), place);
    for (const text of [null, '', 'oops', '19831', '{}', '{"part":9,"through":0.5}', '{"part":-1,"through":0.5}', '{"part":1.5,"through":0.5}', '{"part":1,"through":"half"}', '{"part":1,"through":7}'])
      assert.equal(parsePlace(text, 9), null, text);
  });
});
