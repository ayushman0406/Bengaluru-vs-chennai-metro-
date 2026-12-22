import { CITIES, CORRIDORS, LINE_COLORS, OPENINGS, PHASES, ROUNDS, SCORE, UPDATED_AT } from './live.js';
import { monthLabel } from '../lib/format.js';
import { leadOf } from '../lib/lead.js';

/* Everything the race page says, derived from overview.js. The only writing
   here is the wording around the numbers; every number is computed. */

export const CODES = ['BLR', 'MAA'];
export const OTHER = { BLR: 'MAA', MAA: 'BLR' };
export const name = (code) => CITIES[code].name;

const r1 = (n) => Math.round(n * 10) / 10;
const km = (n) => `${r1(n).toFixed(1)} km`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longMonth = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const round = (id) => ROUNDS.find((r) => r.id === id);
const val = (id, code) => round(id)[code.toLowerCase()].value;

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = (n) => WORDS[n] ?? String(n);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const CHECKED = longDate(UPDATED_AT);
// How far ahead Bengaluru's train is on the first screen: the score, as every other gap between the trains.
export const SCORE_LEAD = leadOf(SCORE.blr, SCORE.maa);
export const SCORELINE = `${SCORE.blr}–${SCORE.maa}`;
export const LEADER = SCORE.blr === SCORE.maa ? null : SCORE.blr > SCORE.maa ? 'BLR' : 'MAA';
// "Six measures", "six scored rounds".
export const MEASURES = word(SCORE.rounds);
export const MEASURES_CAP = cap(MEASURES);
export const INTRO_TITLE = LEADER ? `The race is closer than ${SCORELINE}` : `Level, ${word(SCORE.blr)} rounds each`;

/* Bengaluru's system opened first; the gap explains why size is shown, not scored. */
const monthsBetween = (a, b) => {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
};
const HEAD = monthsBetween(CITIES.BLR.opened, CITIES.MAA.opened);
export const HEAD_START = `${Math.floor(HEAD / 12)} years ${HEAD % 12} months`;
export const OPENED = {
  BLR: longMonth(CITIES.BLR.opened.slice(0, 7)),
  MAA: longMonth(CITIES.MAA.opened.slice(0, 7)),
};
export const NOT_SCORED = `Shown, not scored: Namma Metro opened in ${OPENED.BLR} and Chennai Metro in ${OPENED.MAA}, a head start of ${HEAD_START}.`;

/* Corridors that will add line: under construction, or partly open. */
const opened = (c) => OPENINGS.filter((o) => o.metro === c.metro && o.line === c.name).reduce((s, o) => s + o.km, 0);
const BUILDING = CORRIDORS.filter((c) => c.status === 'Under construction' || c.status === 'Partly operational').map((c) => ({
  ...c,
  remainingKm: r1(c.plannedKm - opened(c)),
}));
const corridor = (id) => CORRIDORS.find((c) => c.id === id);

/* ---------- The eight rounds, in ride order ---------- */

const WINDOW_START_YEAR = Number(UPDATED_AT.slice(0, 4)) - 2;
const QUESTIONS = {
  network: 'How much metro is running?',
  stations: 'How many stations are open?',
  opened24: `Who opened more since ${WINDOW_START_YEAR}?`,
  delivered: 'Who has built more of the plan?',
  costKm: 'Whose kilometre costs less?',
  overrun: 'Who stays closer to budget?',
  avgDelay: 'Whose lines arrive less late?',
  worstDelay: 'Who has the worst delay?',
};

const latestMAA = [...OPENINGS].filter((o) => o.metro === 'MAA').sort((a, b) => b.date.localeCompare(a.date))[0];
const pink = corridor('blr-pink');
const blue = corridor('blr-blue');

/* What each round measures and what it would take to change it. */
function sentence(id) {
  const B = () => val(id, 'BLR');
  const M = () => val(id, 'MAA');
  switch (id) {
    case 'network':
      return `Kilometres carrying passengers. Bengaluru has ${km(B() - M())} more, but it also started first.`;
    case 'stations':
      return `Stations in service, interchanges counted once. Bengaluru has ${B() - M()} more, for the same reason.`;
    case 'opened24':
      return `New line opened in the last two years. Chennai’s ${monthLabel(latestMAA.date.slice(0, 7))} stretch cut the gap to ${km(B() - M())}.`;
    case 'delivered': {
      const need = r1((B() / 100) * CITIES.MAA.sanctionedKm - CITIES.MAA.openKm);
      return `Share of the sanctioned network in service. About ${km(need)} more would put Chennai ahead.`;
    }
    case 'costKm':
      return 'Current cost of the sanctioned network per kilometre. Not like for like: Chennai builds more of it underground.';
    case 'overrun':
      return `Revised cost against the sanction, where a revised cost exists. Bengaluru is ${Math.round(B())}% over, Chennai ${Math.round(M())}%.`;
    case 'avgDelay':
      return `Average delay on each late corridor, against its first deadline. Bengaluru’s is ${r1(B() / M()).toFixed(1)} times Chennai’s.`;
    case 'worstDelay':
      return `The most overdue corridor: Bengaluru’s Pink Line, first due ${monthLabel(pink.original)}, now due ${monthLabel(pink.expected)}.`;
    default:
      return round(id).note;
  }
}

const ORDER = ['network', 'stations', 'opened24', 'delivered', 'costKm', 'overrun', 'avgDelay', 'worstDelay'];

export const RACE_ROUNDS = (() => {
  const tally = { BLR: 0, MAA: 0 };
  return ORDER.map((id) => {
    const r = round(id);
    const scored = r.scored !== false;
    if (scored) tally[r.winner] += 1;
    return {
      id,
      scored,
      question: QUESTIONS[id],
      sentence: sentence(id),
      winner: scored ? r.winner : null,
      // The gap between the two trains, in train lengths. A round that is only shown is run level.
      lead: scored ? leadOf(r.blr.value, r.maa.value, { less: r.direction === 'less' }) : 0,
      rule: scored ? `${r.direction === 'more' ? 'Higher' : 'Lower'} wins.` : NOT_SCORED,
      BLR: r.blr.label,
      MAA: r.maa.label,
      tally: { ...tally },
    };
  });
})();

/* How to read the gap between the trains, with the widest one as the example. */
export const GAP_RULE = (() => {
  const widest = RACE_ROUNDS.reduce((a, b) => (Math.abs(b.lead) > Math.abs(a.lead) ? b : a));
  const share = Math.round(Math.abs(widest.lead) * 100);
  return `The gap between the two trains is the gap between the two figures, in train lengths. In “${widest.question}” one figure is ${share}% smaller than the other, so ${name(widest.winner)}’s train is ${share}% of a train ahead. Rounds that are not scored are run level.`;
})();

/* ---------- Rounds that can still flip ---------- */

const greenExt = OPENINGS.find((o) => o.metro === 'BLR' && o.line === 'Green Line');
const windowEnd = (() => {
  const [y, m, d] = greenExt.date.split('-').map(Number);
  return longDate(`${y + 2}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
})();
const pinkElevatedKm = 7.5; // stated in the Pink Line note: the elevated section due November 2026

export const FLIPS = [
  {
    figure: km(r1((val('delivered', 'BLR') / 100) * CITIES.MAA.sanctionedKm - CITIES.MAA.openKm)),
    text: `More line in service would hand Chennai the delivery round, which Bengaluru leads ${round('delivered').blr.label} to ${round('delivered').maa.label}.`,
  },
  {
    figure: km(val('opened24', 'BLR') - val('opened24', 'MAA')),
    text: `Separates them on new line opened in two years. Bengaluru’s ${greenExt.km} km Green Line extension drops out of that window on ${windowEnd}.`,
  },
  {
    figure: km(pinkElevatedKm),
    text: `Bengaluru’s Pink Line elevated stretch, due November 2026, would lift its delivery share to ${r1(((CITIES.BLR.openKm + pinkElevatedKm) / CITIES.BLR.sanctionedKm) * 100).toFixed(1)}%.`,
  },
  {
    figure: `${val('avgDelay', 'BLR') - val('avgDelay', 'MAA')} months`,
    text: `Bengaluru’s gap on average delay. Every month its airport line slips past ${monthLabel(blue.expected)} adds to it.`,
  },
];

/* ---------- If every date holds ---------- */

function kmOn(code, ym) {
  const due = BUILDING.filter((c) => c.metro === code && c.expected && c.expected <= ym);
  return r1(CITIES[code].openKm + due.reduce((s, c) => s + c.remainingKm, 0));
}

const MILESTONES = [
  { id: 'now', label: 'Now', ym: UPDATED_AT.slice(0, 7) },
  { id: pink.expected, label: longMonth(pink.expected), ym: pink.expected },
  { id: blue.expected, label: longMonth(blue.expected), ym: blue.expected },
  { id: '2028-12', label: longMonth('2028-12'), ym: '2028-12' },
];

export const TIMETABLE = MILESTONES.map((m) => {
  const BLR = kmOn('BLR', m.ym);
  const MAA = kmOn('MAA', m.ym);
  const lead = BLR >= MAA ? 'BLR' : 'MAA';
  const gap = km(Math.abs(BLR - MAA));
  const due = BUILDING.filter((c) => c.expected === m.ym);
  let text;
  if (m.id === 'now') text = `${name(lead)} leads by ${gap} today. Every date below is the one each city has published.`;
  else if (due.every((c) => c.metro === 'BLR'))
    text = `Bengaluru’s ${due.map((c) => c.name).join(' and ')} ${due.length > 1 ? 'are' : 'is'} due. The lead would be ${gap}. Chennai opens Phase 2 in stages, but has published no firm date before December 2028.`;
  else text = `Chennai’s three Phase 2 corridors are due. The gap closes to ${gap}, and Chennai would have opened every kilometre it has sanctioned. Bengaluru’s Phase 3 has no date.`;
  return {
    ...m,
    text,
    lead: leadOf(BLR, MAA),
    cities: {
      BLR: { km: BLR, of: CITIES.BLR.sanctionedKm, share: r1((BLR / CITIES.BLR.sanctionedKm) * 100) },
      MAA: { km: MAA, of: CITIES.MAA.sanctionedKm, share: r1((MAA / CITIES.MAA.sanctionedKm) * 100) },
    },
  };
});

/* ---------- Every promise, and when it lands ---------- */

export const DEADLINES = CODES.map((code) => ({
  code,
  rows: CORRIDORS.filter((c) => c.metro === code).map((c) => {
    let when;
    if (c.opened) when = `Opened ${monthLabel(c.opened)}`;
    else if (c.expected) when = `Due ${monthLabel(c.expected)}`;
    else when = 'No date announced';
    return {
      id: c.id,
      line: c.name,
      color: LINE_COLORS[c.name] || null,
      promised: c.original ? `Promised ${monthLabel(c.original)}` : 'No first deadline published',
      when,
      late: c.delayLabel ? `${c.delayLabel} late` : null,
      partly: c.status === 'Partly operational',
    };
  }),
}));

/* ---------- From promise to platform ---------- */

const sumKm = (list) => r1(list.reduce((s, c) => s + c.plannedKm, 0));
export const STAGES = [
  {
    id: 'proposed',
    name: 'Proposed',
    text: 'Announced with a project report, but not yet sanctioned. Nothing can be built until it is.',
    cities: {
      BLR: km(sumKm(CORRIDORS.filter((c) => c.metro === 'BLR' && c.status === 'DPR stage'))),
      MAA: 'Not tracked',
    },
  },
  {
    id: 'sanctioned',
    name: 'Sanctioned',
    text: 'Approved and funded by the Union Cabinet, with construction yet to begin.',
    cities: {
      BLR: km(sumKm(CORRIDORS.filter((c) => c.metro === 'BLR' && c.status === 'Approved'))),
      MAA: km(sumKm(CORRIDORS.filter((c) => c.metro === 'MAA' && c.status === 'Approved'))),
    },
  },
  {
    id: 'building',
    name: 'Under construction',
    text: 'Viaducts, tunnels and stations in progress. This is where the next round is won or lost.',
    cities: {
      BLR: km(BUILDING.filter((c) => c.metro === 'BLR').reduce((s, c) => s + c.remainingKm, 0)),
      MAA: km(BUILDING.filter((c) => c.metro === 'MAA').reduce((s, c) => s + c.remainingKm, 0)),
    },
  },
  {
    id: 'open',
    name: 'Open',
    text: 'Passed its safety inspection and carrying passengers.',
    cities: { BLR: km(CITIES.BLR.openKm), MAA: km(CITIES.MAA.openKm) },
  },
];

/* ---------- Openers for the intro ---------- */

export const LATEST = {
  MAA: `Chennai opened ${km(latestMAA.km)} from ${latestMAA.name.replace(' – ', ' to ')} on ${longDate(latestMAA.date)}.`,
  BLR: `Bengaluru’s airport line, first due ${longMonth(blue.original)}, is now due ${longMonth(blue.expected)}.`,
};

export const PHASE_ROWS = PHASES.map((p) => ({ ...p, city: name(p.metro) }));
