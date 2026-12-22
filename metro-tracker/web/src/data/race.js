import * as live from './live.js';
import { UNAVAILABLE, monthLabel } from '../lib/format.js';
import { leadOf } from '../lib/lead.js';

/* Everything the race page says, worked out from the figures. The only writing here is the wording
   around the numbers: every number is computed, and what a sentence claims (who leads, what an
   opening did to the gap, what is due next) is decided by the figures too, so changing one never
   leaves an old story on the page. */

const CODES = ['BLR', 'MAA'];
const OTHER = { BLR: 'MAA', MAA: 'BLR' };

const r1 = (n) => Math.round(n * 10) / 10;
const sum = (list) => list.reduce((s, n) => s + n, 0);
/** A total is only known when every part of it is. */
const total = (parts) => (parts.includes(null) ? null : r1(sum(parts)));
const km = (n) => (n === null ? UNAVAILABLE : `${r1(n).toFixed(1)} km`);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longMonth = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
const longDate = (iso) => `${Number(iso.slice(8))} ${longMonth(iso.slice(0, 7))}`;
const yearsOn = (iso, n) => `${Number(iso.slice(0, 4)) + n}${iso.slice(4)}`;
const monthsBetween = (a, b) => {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
};

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = (n) => WORDS[n] ?? String(n);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const listed = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
/** "Yellow, Purple and Red Lines"; names that are not all lines are given in full. */
const linesOf = (corridors) => {
  const names = corridors.map((c) => c.name);
  return names.length > 1 && names.every((n) => n.endsWith(' Line')) ? `${listed(names.map((n) => n.slice(0, -5)))} Lines` : listed(names);
};

const ORDER = ['network', 'stations', 'opened24', 'delivered', 'costKm', 'overrun', 'avgDelay', 'worstDelay'];

/** @param figures the exports of overview.js, or the API's in the same shape */
export function raceFrom({ CITIES, CORRIDORS, LINE_COLORS, OPENINGS, PHASES, ROUNDS, SCORE, UPDATED_AT }) {
  const name = (code) => CITIES[code].name;
  const today = UPDATED_AT.slice(0, 7);
  const round = (id) => ROUNDS.find((r) => r.id === id);
  const side = (id, code) => round(id)[code.toLowerCase()];

  /** A round's two figures by size; null while either is missing, because then there is nothing to compare. */
  function compare(id) {
    const [b, m] = CODES.map((code) => side(id, code).value);
    if (b === null || m === null) return null;
    const more = b >= m ? 'BLR' : 'MAA';
    return { more, less: OTHER[more], high: Math.max(b, m), low: Math.min(b, m), gap: Math.abs(b - m) };
  }

  /* ---------- What has opened, and what is still to come ---------- */

  const openings = OPENINGS.filter((o) => o.km !== null).sort((a, b) => b.date.localeCompare(a.date));
  const inWindow = openings.filter((o) => o.date >= yearsOn(UPDATED_AT, -2) && o.date <= UPDATED_AT);
  const openedOn = (c) => openings.filter((o) => o.metro === c.metro && o.line === c.name);

  const building = CORRIDORS.filter((c) => c.status === 'Under construction' || c.status === 'Partly operational').map((c) => ({
    ...c,
    remainingKm: total([c.plannedKm, ...openedOn(c).map((o) => -o.km)]),
  }));
  // Soonest first. A date that has passed without the line opening did not hold, so nothing counts on it.
  const due = building.filter((c) => c.expected && c.expected >= today).sort((a, b) => a.expected.localeCompare(b.expected));
  const remaining = (corridors) => total(corridors.map((c) => c.remainingKm));
  /** Kilometres a city still needs in service to have built this share of its plan. */
  const kmToReach = (code, share) => r1((share / 100) * CITIES[code].sanctionedKm - CITIES[code].openKm);
  const shareOf = (code, length) => r1((length / CITIES[code].sanctionedKm) * 100);

  /* ---------- The headline ---------- */

  const LEADER = SCORE.blr === SCORE.maa ? null : SCORE.blr > SCORE.maa ? 'BLR' : 'MAA';
  const HEAD = monthsBetween(CITIES.BLR.opened, CITIES.MAA.opened);
  // Bengaluru's system opened first, which is why size is shown and not scored.
  const NOT_SCORED = `Shown, not scored: Namma Metro opened in ${longMonth(CITIES.BLR.opened.slice(0, 7))} and Chennai Metro in ${longMonth(CITIES.MAA.opened.slice(0, 7))}, a head start of ${Math.floor(HEAD / 12)} years ${HEAD % 12} months.`;

  /* ---------- The eight rounds, in ride order ---------- */

  const QUESTIONS = {
    network: 'How much metro is running?',
    stations: 'How many stations?',
    opened24: `Who opened more since ${Number(UPDATED_AT.slice(0, 4)) - 2}?`,
    delivered: 'Who has built more of the plan?',
    costKm: 'Whose kilometre costs less?',
    overrun: 'Who stays closer to budget?',
    avgDelay: 'Whose lines arrive less late?',
    worstDelay: 'Who has the worst delay?',
  };

  // What each round measures.
  const MEASURED = {
    network: 'Kilometres carrying passengers.',
    stations: 'Stations in service, interchanges counted once.',
    opened24: 'New line opened in the last two years.',
    delivered: 'Share of the sanctioned network in service.',
    costKm: 'Current cost of the sanctioned network per kilometre. Not like for like: Chennai builds more of it underground.',
    overrun: 'Revised cost against the sanction, where a revised cost exists.',
    avgDelay: 'Average delay on each late corridor, against its first deadline.',
    worstDelay: 'The longest any corridor has kept its city waiting, against its first deadline.',
  };

  // What the two figures say, and what it would take to change it.
  const SHOWN = {
    network: ({ more, gap }) => `${name(more)} has ${km(gap)} more, ${more === 'BLR' ? 'but it also started first' : 'though it started later'}.`,
    stations: ({ more, gap }) => `${name(more)} has ${gap} more${more === compare('network')?.more ? ', for the same reason' : ''}.`,
    opened24: ({ more, gap }) => {
      const [last] = inWindow;
      if (!last) return '';
      const stretch = `${name(last.metro)}’s ${monthLabel(last.date.slice(0, 7))} stretch`;
      if (last.metro !== more) return `${stretch} cut the gap to ${km(gap)}.`;
      const ledBefore = side('opened24', more).value - last.km >= side('opened24', OTHER[more]).value;
      return ledBefore ? `${stretch} widened the gap to ${km(gap)}.` : `${stretch} put it ${km(gap)} ahead.`;
    },
    delivered: ({ less, high }) => `About ${km(kmToReach(less, high))} more would put ${name(less)} ahead.`,
    overrun: () => `${name('BLR')} is ${Math.round(side('overrun', 'BLR').value)}% over, ${name('MAA')} ${Math.round(side('overrun', 'MAA').value)}%.`,
    avgDelay: ({ more, less, high, low }) => (low > 0 ? `${name(more)}’s is ${(high / low).toFixed(1)} times ${name(less)}’s.` : `${name(less)} has no late corridor.`),
  };

  function sentence(id) {
    const worst = id === 'worstDelay' && CORRIDORS.filter((c) => c.delayMonths > 0).sort((a, b) => b.delayMonths - a.delayMonths)[0];
    if (worst) return `The most overdue corridor: ${name(worst.metro)}’s ${worst.name}, first due ${monthLabel(worst.original)}, ${worst.opened ? `opened ${monthLabel(worst.opened)}` : `now due ${monthLabel(worst.expected)}`}.`;
    const both = compare(id);
    if (!both || !SHOWN[id]) return MEASURED[id];
    return `${MEASURED[id]} ${both.gap === 0 ? 'The two are level.' : SHOWN[id](both)}`.trim();
  }

  const tally = { BLR: 0, MAA: 0 };
  const RACE_ROUNDS = ORDER.map((id) => {
    const r = round(id);
    const scored = r.scored !== false;
    if (scored) for (const code of CODES) tally[code] += r.winner === code ? 1 : r.winner === 'draw' ? 0.5 : 0;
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

  /* How to read the gap between the trains, with the widest one as the example. */
  const widest = RACE_ROUNDS.reduce((a, b) => (Math.abs(b.lead) > Math.abs(a.lead) ? b : a));
  const widestShare = Math.round(Math.abs(widest.lead) * 100);
  const GAP_RULE = `The gap between the two trains is the gap between the two figures, in train lengths. In “${widest.question}” one figure is ${widestShare}% smaller than the other, so ${name(widest.lead < 0 ? 'MAA' : 'BLR')}’s train is ${widestShare}% of a train ahead. Rounds that are not scored are run level.`;

  /* ---------- Rounds that can still flip: how close each is, and the next thing that can move it ---------- */

  const FLIPS = [
    () => {
      const x = compare('delivered');
      return x && { figure: km(kmToReach(x.less, x.high)), text: `More line in service would hand ${name(x.less)} the delivery round, which ${name(x.more)} leads ${side('delivered', x.more).label} to ${side('delivered', x.less).label}.` };
    },
    () => {
      const x = compare('opened24');
      const oldest = inWindow.at(-1);
      return x && oldest && { figure: x.gap ? km(x.gap) : 'Nothing', text: `Separates them on new line opened in two years. ${name(oldest.metro)}’s ${km(oldest.km)} on the ${oldest.line} drops out of that window after ${longDate(yearsOn(oldest.date, 2))}.` };
    },
    () => {
      const [next] = due;
      const together = due.filter((c) => c.metro === next.metro && c.expected === next.expected);
      const added = remaining(together);
      const length = next && total([CITIES[next.metro].openKm, added]);
      return length && { figure: km(added), text: `${name(next.metro)}’s ${linesOf(together)}, due ${longMonth(next.expected)}, would lift its delivery share to ${shareOf(next.metro, length).toFixed(1)}%.` };
    },
    () => {
      const x = compare('avgDelay');
      const slipping = x && due.filter((c) => c.metro === x.more && c.original).at(-1);
      return x && x.gap > 0 && { figure: `${x.gap} ${x.gap === 1 ? 'month' : 'months'}`, text: `${name(x.more)}’s gap on average delay.${slipping ? ` Every month its ${slipping.name} slips past ${longMonth(slipping.expected)} adds to it.` : ''}` };
    },
  ].map((flip) => flip()).filter(Boolean);

  /* ---------- If every date holds: now, then each month either city has a line due ---------- */

  const dates = [null, ...new Set(due.map((c) => c.expected))];
  // Each network's length on each date. The first is what is in service today, whatever is due this month.
  const lengths = dates.map((ym) => Object.fromEntries(CODES.map((code) => [code, total([CITIES[code].openKm, ...due.filter((c) => c.metro === code && ym && c.expected <= ym).map((c) => c.remainingKm)])])));

  /** Who is ahead with these lengths, and by how much; null while either is missing. */
  const standing = ({ BLR, MAA }) => (BLR === null || MAA === null ? null : { lead: BLR >= MAA ? 'BLR' : 'MAA', gap: r1(Math.abs(BLR - MAA)) });

  /** What a date brings: whose lines, what they do to the gap, and what still has no date. */
  function milestone(i) {
    const ym = dates[i];
    const [was, is] = [standing(lengths[i - 1]), standing(lengths[i])];
    const opening = due.filter((c) => c.expected === ym);
    const cities = CODES.filter((code) => opening.some((c) => c.metro === code));
    const parts = [`${listed(cities.map((code) => `${name(code)}’s ${linesOf(opening.filter((c) => c.metro === code))}`))} ${opening.length > 1 ? 'are' : 'is'} due.`];

    if (is) {
      const complete = cities.filter((code) => lengths[i][code] >= CITIES[code].sanctionedKm);
      const whole = complete.length ? `, and ${listed(complete.map(name))} would have opened every kilometre ${complete.length > 1 ? 'they have' : 'it has'} sanctioned` : '';
      if (is.lead !== was.lead) parts.push(`${name(is.lead)} would take the lead, by ${km(is.gap)}${whole}.`);
      else parts.push(`${is.gap < was.gap ? 'The gap closes to' : 'The lead would be'} ${km(is.gap)}${whole}.`);
    }

    for (const code of CODES.filter((c) => !cities.includes(c))) {
      const next = due.find((c) => c.metro === code && c.expected > ym);
      if (next) parts.push(`${name(code)} has published no firm date before ${longMonth(next.expected)}.`);
    }
    if (i === dates.length - 1) for (const c of CORRIDORS) if (c.status === 'Approved' && !c.expected) parts.push(`${name(c.metro)}’s ${c.phase} has no date.`);
    return parts.join(' ');
  }

  const now = standing(lengths[0]);
  const TIMETABLE = dates.map((ym, i) => ({
    id: ym ?? 'now',
    label: ym ? longMonth(ym) : 'Now',
    text: ym ? milestone(i) : `${now ? `${name(now.lead)} leads by ${km(now.gap)} today. ` : ''}Every date below is the one each city has published.`,
    lead: leadOf(lengths[i].BLR, lengths[i].MAA),
    cities: Object.fromEntries(CODES.map((code) => [code, { km: lengths[i][code], of: CITIES[code].sanctionedKm, share: lengths[i][code] === null ? null : shareOf(code, lengths[i][code]) }])),
  }));

  /* ---------- Every promise, and when it lands ---------- */

  function openSoFar(c) {
    const parts = openedOn(c);
    if (c.status !== 'Partly operational' || !parts.length) return null;
    return `${r1(sum(parts.map((o) => o.km)))} km open ${parts.length > 1 ? 'as of' : 'since'} ${monthLabel(parts[0].date.slice(0, 7))}`;
  }

  const DEADLINES = CODES.map((code) => ({
    code,
    rows: CORRIDORS.filter((c) => c.metro === code).map((c) => {
      let when = 'No date announced';
      if (c.opened) when = `Opened ${monthLabel(c.opened)}`;
      else if (c.expected) when = `${c.expected < today ? 'Was due' : 'Due'} ${monthLabel(c.expected)}`;
      return {
        id: c.id,
        line: c.name,
        color: LINE_COLORS[c.name] || null,
        promised: c.original ? `Promised ${monthLabel(c.original)}` : 'No first deadline published',
        when,
        late: c.delayLabel ? `${c.delayLabel} late` : null,
        open: openSoFar(c),
      };
    }),
  }));

  /* ---------- From promise to platform ---------- */

  const planned = (code, status) => km(total(CORRIDORS.filter((c) => c.metro === code && c.status === status).map((c) => c.plannedKm)));
  const STAGES = [
    {
      id: 'proposed',
      name: 'Proposed',
      text: 'Announced with a project report, but not yet sanctioned. Nothing can be built until it is.',
      cities: { BLR: planned('BLR', 'DPR stage'), MAA: 'Not tracked' },
    },
    {
      id: 'sanctioned',
      name: 'Sanctioned',
      text: 'Approved and funded by the Union Cabinet, with construction yet to begin.',
      cities: { BLR: planned('BLR', 'Approved'), MAA: planned('MAA', 'Approved') },
    },
    {
      id: 'building',
      name: 'Under construction',
      text: 'Viaducts, tunnels and stations in progress. This is where the next round is won or lost.',
      cities: Object.fromEntries(CODES.map((code) => [code, km(remaining(building.filter((c) => c.metro === code)))])),
    },
    {
      id: 'open',
      name: 'Open',
      text: 'Passed its safety inspection and carrying passengers.',
      cities: Object.fromEntries(CODES.map((code) => [code, km(CITIES[code].openKm)])),
    },
  ];

  /* ---------- Openers for the intro: a city's newest stretch, or how its next one has slipped ---------- */

  function latest(code) {
    const last = openings.find((o) => o.metro === code);
    if (last && last.date > yearsOn(UPDATED_AT, -1)) return `${name(code)} opened ${km(last.km)} from ${last.name.replace(' – ', ' to ')} on ${longDate(last.date)}.`;
    const next = due.find((c) => c.metro === code);
    if (!next) return `${name(code)} has published no date for its next line.`;
    return `${name(code)}’s ${next.name}${next.original && next.original < next.expected ? `, first due ${longMonth(next.original)}, is now` : ' is'} due ${longMonth(next.expected)}.`;
  }

  return {
    CHECKED: longDate(UPDATED_AT),
    // How far ahead Bengaluru's train is on the first screen: the score, as every other gap between the trains.
    SCORE_LEAD: leadOf(SCORE.blr, SCORE.maa),
    // "Six measures", "Six scored rounds".
    MEASURES_CAP: cap(word(SCORE.rounds)),
    INTRO_TITLE: LEADER ? `The race is closer than ${SCORE.blr}–${SCORE.maa}` : `Level, ${word(SCORE.blr)} rounds each`,
    NOT_SCORED,
    RACE_ROUNDS,
    GAP_RULE,
    FLIPS,
    TIMETABLE,
    DEADLINES,
    STAGES,
    LATEST: Object.fromEntries(CODES.map((code) => [code, latest(code)])),
    PHASE_ROWS: PHASES.map((p) => ({ ...p, city: name(p.metro) })),
  };
}

export const { CHECKED, SCORE_LEAD, MEASURES_CAP, INTRO_TITLE, NOT_SCORED, RACE_ROUNDS, GAP_RULE, FLIPS, TIMETABLE, DEADLINES, STAGES, LATEST, PHASE_ROWS } = raceFrom(live);
