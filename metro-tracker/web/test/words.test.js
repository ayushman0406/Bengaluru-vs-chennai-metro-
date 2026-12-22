import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as november from '../../server/test/fixtures/overview-2026-11-01.js';
import { raceFrom } from '../src/data/race.js';

/* What the page says about a set of figures. The November figures are a frozen copy, so these tests
   keep their meaning after overview.js moves on; each change below is one a person could accept. */

const figures = (change = () => {}) => {
  const page = structuredClone({ ...november });
  change(page);
  return page;
};
const corridor = (page, id) => page.CORRIDORS.find((c) => c.id === id);
const round = (page, id) => page.ROUNDS.find((r) => r.id === id);
const said = (race, id) => race.RACE_ROUNDS.find((r) => r.id === id).sentence;

const pinkOpens = (page) => {
  page.UPDATED_AT = '2026-12-22';
  page.OPENINGS.unshift({ metro: 'BLR', line: 'Pink Line', name: 'Kalena Agrahara – Suddagunte Palya', date: '2026-11-14', stations: 6, km: 7.5 });
  Object.assign(page.CITIES.BLR, { openKm: 103.6, stations: 88 });
  corridor(page, 'blr-pink').status = 'Partly operational';
  round(page, 'network').blr = { value: 103.6, label: '103.6 km' };
  round(page, 'stations').blr = { value: 88, label: '88' };
  round(page, 'opened24').blr = { value: 26.7, label: '26.7 km' };
  round(page, 'delivered').blr = { value: 47, label: '47.0%' };
};
const blueSlips = (page) => {
  Object.assign(corridor(page, 'blr-blue'), { expected: '2028-12', delayMonths: 36, delayLabel: '3 yr' });
};

describe('what the page says about November’s figures', () => {
  const race = raceFrom(figures());

  it('names the newest opening and what it did to the gap', () => {
    assert.equal(said(race, 'opened24'), 'New line opened in the last two years. Chennai’s Oct 2026 stretch cut the gap to 7.7 km.');
  });

  it('says how close each round is, and what would move it', () => {
    assert.deepEqual(race.FLIPS.map((f) => [f.figure, f.text]), [
      ['6.7 km', 'More line in service would hand Chennai the delivery round, which Bengaluru leads 43.6% to 39.7%.'],
      ['7.7 km', 'Separates them on new line opened in two years. Bengaluru’s 3.1 km on the Green Line drops out of that window after 7 November 2026.'],
      ['21.3 km', 'Bengaluru’s Pink Line, due March 2027, would lift its delivery share to 53.3%.'],
      ['25 months', 'Bengaluru’s gap on average delay. Every month its Blue Line slips past March 2028 adds to it.'],
    ]);
  });

  it('gives each published date its own place in the timetable', () => {
    assert.deepEqual(race.TIMETABLE.map((t) => [t.label, t.cities.BLR.km, t.cities.MAA.km]), [['Now', 96.1, 68.8], ['March 2027', 117.4, 68.8], ['March 2028', 175.6, 68.8], ['December 2028', 175.6, 173.1]]);
    assert.equal(race.TIMETABLE[1].text, 'Bengaluru’s Pink Line is due. The lead would be 48.6 km. Chennai has published no firm date before December 2028.');
    assert.equal(race.TIMETABLE[3].text, 'Chennai’s Yellow, Purple and Red Lines are due. The gap closes to 2.5 km, and Chennai would have opened every kilometre it has sanctioned. Bengaluru’s Phase 3 has no date.');
  });

  it('opens with each city’s latest news', () => {
    assert.equal(race.LATEST.MAA, 'Chennai opened 14.6 km from Poonamallee Bypass to Vadapalani on 11 October 2026.');
    assert.equal(race.LATEST.BLR, 'Bengaluru’s Pink Line, first due December 2020, is now due March 2027.');
  });
});

describe('when a stretch of Bengaluru’s Pink Line opens', () => {
  const race = raceFrom(figures(pinkOpens));

  it('says it widened the gap', () => {
    assert.equal(said(race, 'opened24'), 'New line opened in the last two years. Bengaluru’s Nov 2026 stretch widened the gap to 12.1 km.');
    assert.equal(race.LATEST.BLR, 'Bengaluru opened 7.5 km from Kalena Agrahara to Suddagunte Palya on 14 November 2026.');
  });

  it('looks ahead to the next thing that can move, not back at one that has', () => {
    assert.match(race.FLIPS[1].text, /Bengaluru’s 19\.\d km on the Yellow Line drops out of that window after 11 August 2027\.$/);
    assert.deepEqual([race.FLIPS[2].figure, race.FLIPS[2].text], ['13.8 km', 'Bengaluru’s Pink Line, due March 2027, would lift its delivery share to 53.3%.']);
  });

  it('counts the stretch once', () => {
    assert.deepEqual(race.TIMETABLE.map((t) => t.cities.BLR.km), [103.6, 117.4, 175.6, 175.6]);
    assert.equal(race.DEADLINES[0].rows.find((r) => r.id === 'blr-pink').open, '7.5 km open since Nov 2026');
  });
});

describe('when dates move', () => {
  it('puts two cities due in the same month in one place', () => {
    const race = raceFrom(figures(blueSlips));
    assert.deepEqual(race.TIMETABLE.map((t) => t.id), ['now', '2027-03', '2028-12']);
    assert.equal(race.TIMETABLE[2].text, 'Bengaluru’s Blue Line and Chennai’s Yellow, Purple and Red Lines are due. The gap closes to 2.5 km, and Chennai would have opened every kilometre it has sanctioned. Bengaluru’s Phase 3 has no date.');
  });

  it('does not count a line as open because its date has passed', () => {
    const race = raceFrom(figures((page) => (page.UPDATED_AT = '2027-04-10')));
    assert.deepEqual([race.TIMETABLE[0].cities.BLR.km, race.TIMETABLE.map((t) => t.id)], [96.1, ['now', '2028-03', '2028-12']]);
    assert.equal(race.DEADLINES[0].rows.find((r) => r.id === 'blr-pink').when, 'Was due Mar 2027');
  });

  it('does not count a line as open while it is only due this month', () => {
    const race = raceFrom(figures((page) => (page.UPDATED_AT = '2027-03-10')));
    assert.deepEqual(race.TIMETABLE.slice(0, 2).map((t) => [t.label, t.cities.BLR.km]), [['Now', 96.1], ['March 2027', 117.4]]);
    assert.match(race.TIMETABLE[0].text, /^Bengaluru leads by 27\.3 km today\./);
    assert.match(race.TIMETABLE[1].text, /The lead would be 48\.6 km\./);
  });

  it('follows the lead when it changes hands', () => {
    const race = raceFrom(figures((page) => {
      Object.assign(page.CITIES.MAA, { openKm: 110 });
      round(page, 'network').maa = { value: 110, label: '110.0 km' };
      round(page, 'delivered').maa = { value: 63.5, label: '63.5%' };
      round(page, 'delivered').winner = 'MAA';
    }));
    assert.equal(said(race, 'network'), 'Kilometres carrying passengers. Chennai has 13.9 km more, though it started later.');
    assert.match(said(race, 'delivered'), /would put Bengaluru ahead\.$/);
    assert.match(race.TIMETABLE[1].text, /Bengaluru would take the lead, by /);
  });
});

describe('whatever the figures', () => {
  const all = (race) => JSON.stringify([race.INTRO_TITLE, race.RACE_ROUNDS.map((r) => r.sentence), race.FLIPS, race.TIMETABLE.map((t) => t.text), race.LATEST, race.DEADLINES, race.STAGES, race.GAP_RULE]);

  it('never prints a number it does not have', () => {
    const missing = {
      'one network length': (p) => { p.CITIES.MAA.openKm = null; for (const id of ['network', 'delivered']) Object.assign(round(p, id), { maa: { value: null, label: 'Not yet announced' }, winner: null }); },
      'one cost overrun': (p) => Object.assign(round(p, 'overrun'), { maa: { value: null, label: 'Not yet announced' }, winner: null }),
      'every due date': (p) => p.CORRIDORS.forEach((c) => { if (!c.opened) Object.assign(c, { expected: null, delayMonths: null, delayLabel: null }); }),
      'every opening': (p) => { p.OPENINGS.length = 0; for (const side of ['blr', 'maa']) round(p, 'opened24')[side] = { value: null, label: 'Not yet announced' }; round(p, 'opened24').winner = null; },
    };
    for (const [what, change] of Object.entries(missing)) assert.doesNotMatch(all(raceFrom(figures(change))), /NaN|undefined|Infinity|\bnull (?:km|months)|’s null/, what);
  });

  it('says a length is not yet announced, never 0', () => {
    const race = raceFrom(figures((p) => {
      p.CITIES.MAA.openKm = null;
      corridor(p, 'blr-blue').plannedKm = null;
    }));
    const stage = (id) => race.STAGES.find((s) => s.id === id).cities;
    assert.equal(stage('open').MAA, 'Not yet announced');
    assert.equal(stage('building').BLR, 'Not yet announced');
    assert.deepEqual(race.TIMETABLE.map((t) => t.cities.MAA.km), [null, null, null, null]);
    assert.deepEqual(race.TIMETABLE.map((t) => t.cities.BLR.km), [96.1, 117.4, null, null]);
    assert.ok(race.TIMETABLE.every((t) => t.lead === 0));
  });

  it('gives half a round each for a draw, like the score', () => {
    const race = raceFrom(figures((p) => {
      round(p, 'costKm').maa = { ...round(p, 'costKm').blr };
      round(p, 'costKm').winner = 'draw';
    }));
    assert.deepEqual(race.RACE_ROUNDS.at(-1).tally, { BLR: 2.5, MAA: 3.5 });
  });
});
