import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ROUNDS, SCORE } from '../src/data/overview.js';
import { GAP_RULE, RACE_ROUNDS, SCORE_LEAD, TIMETABLE } from '../src/data/race.js';
import { leadOf } from '../src/lib/lead.js';
import { frame, project } from '../src/three/frame.js';
import { follow, track } from '../src/three/tracks.js';

const near = (a, b, within = 1e-6) => assert.ok(Math.abs(a - b) <= within, `${a} is not within ${within} of ${b}`);

describe('the gap between the trains is the gap between the figures', () => {
  it('is the share one figure falls short of the other, signed for who leads', () => {
    near(leadOf(200, 150), 0.25);
    near(leadOf(150, 200), -0.25);
    near(leadOf(30, 60, { less: true }), 0.5); // lower wins, so a leads
    assert.equal(leadOf(3, 3), 0);
    near(leadOf(5, 0), 1);
  });

  it('moves nobody when a figure is missing', () => {
    assert.equal(leadOf(null, 12), 0);
    assert.equal(leadOf(12, undefined), 0);
  });

  it('puts the winner of every scored round ahead, and runs the others level', () => {
    for (const r of RACE_ROUNDS) {
      const { blr, maa } = ROUNDS.find((x) => x.id === r.id);
      if (!r.scored) assert.equal(r.lead, 0, r.id);
      else {
        assert.equal(r.lead > 0 ? 'BLR' : 'MAA', r.winner, r.id);
        near(Math.abs(r.lead), 1 - Math.min(blr.value, maa.value) / Math.max(blr.value, maa.value));
      }
    }
  });

  it('shows the score on the first screen and the kilometres in the timetables the same way', () => {
    near(SCORE_LEAD, leadOf(SCORE.blr, SCORE.maa));
    for (const t of TIMETABLE) near(t.lead, leadOf(t.cities.BLR.km, t.cities.MAA.km));
  });

  it('explains the rule with a true example', () => {
    const widest = Math.max(...RACE_ROUNDS.map((r) => Math.abs(r.lead)));
    assert.ok(GAP_RULE.includes(`${Math.round(widest * 100)}%`));
  });
});

describe('framing', () => {
  const pair = { x: [-20, 0], y: [0, 4.4], z: [-4.7, 4.7] };
  const views = [{ w: 1440, h: 900, fov: 28 }, { w: 390, h: 844, fov: 36 }, { w: 1024, h: 768, fov: 28 }];

  it('fits the picture inside the space the page leaves, at every size and angle', () => {
    for (const view of views) {
      for (const az of [-60, -20, 3, 45, 85]) {
        const gap = { left: view.w * 0.1, right: view.w * 0.9, top: view.h * 0.4, bottom: view.h * 0.8 };
        const cam = frame({ az, el: 8, subject: pair }, gap, view);
        const b = project(pair, { ...cam, target: [cam.tx, cam.ty, cam.tz] }, view);
        const [dx, dy] = [cam.shiftX * view.w, cam.shiftY * view.h];
        assert.ok(b.left + dx >= gap.left - 2 && b.right + dx <= gap.right + 2, `${view.w} az ${az}: runs off sideways`);
        assert.ok(b.top + dy >= gap.top - 2 && b.bottom + dy <= gap.bottom + 2, `${view.w} az ${az}: leaves its band`);
      }
    }
  });

  it('keeps the trains behind the leader from rising into the words above', () => {
    const view = views[0];
    const behind = { x: [-90, -20], y: [0, 4.6], z: [-4.7, 4.7] };
    const gap = { left: 0, right: view.w, top: 400, bottom: 720 };
    const cam = frame({ az: 40, el: 12, subject: pair, behind, fit: 'height' }, gap, view);
    const b = project(behind, { ...cam, target: [cam.tx, cam.ty, cam.tz] }, view);
    assert.ok(b.top + cam.shiftY * view.h >= gap.top - 2);
  });
});

describe('scroll tracks', () => {
  it('read the same value for a position however it was reached', () => {
    const x = track([[300, 30, 'linear'], [0, 0], [100, 10, 'linear']]);
    assert.deepEqual([-50, 0, 50, 100, 200, 300, 900].map(x), [0, 0, 5, 10, 20, 30, 30]);
  });

  it('blend whole camera positions, and ask live values each time', () => {
    let lead = 0.2;
    const t = track([[0, { az: 0, el: 10 }], [10, () => ({ az: 40, el: lead * 100 }), 'linear']]);
    assert.deepEqual(t(5), { az: 20, el: 15 });
    lead = 0.4;
    assert.deepEqual(t(5), { az: 20, el: 25 });
  });

  it('jump, rather than drift, into a key that holds', () => {
    const t = track([[0, 1], [10, 2, 'hold']]);
    assert.deepEqual([9.99, 10].map(t), [1, 2]);
  });

  it('follow the scroll at the same pace whatever the frame rate', () => {
    let slow = 0;
    let fast = 0;
    for (let i = 0; i < 30; i++) slow = follow(slow, 100, 1 / 30, 0.16);
    for (let i = 0; i < 120; i++) fast = follow(fast, 100, 1 / 120, 0.16);
    near(slow, fast, 1e-6);
  });
});
