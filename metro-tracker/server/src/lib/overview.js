import { TOLERANCE_PCT } from './parse.js';

/* Everything the page shows, computed from the curated baseline as of one date. Pure: no database,
   no clock (the caller passes `asOf` and `now`), so it can be tested against overview.js directly.

   The output has the same shape as the exports of web/src/data/overview.js, so the page can read
   either. Scraped values never change a figure here: they only add review flags, source statuses
   and headlines. A figure that is not known stays null and is labelled "Not yet announced". */

export const UNAVAILABLE = 'Not yet announced';
export const CODES = ['BLR', 'MAA'];
const OTHER = { BLR: 'MAA', MAA: 'BLR' };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');

/** Decimal rounding that keeps null as null (43.603 → 43.6 at dp 1). */
export function round(n, dp = 0) {
  if (n === null || n === undefined || !Number.isFinite(n)) return null;
  return Number(`${Math.round(Number(`${n}e${dp}`))}e-${dp}`);
}
const sum = (values) => values.reduce((s, v) => s + v, 0);

/* ---------- Dates ('YYYY-MM' months, 'YYYY-MM-DD' days) ---------- */

export function monthsBetween(fromYm, toYm) {
  const [y1, m1] = fromYm.split('-').map(Number);
  const [y2, m2] = toYm.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1);
}

export function addMonths(isoDay, n) {
  const [y, m, d] = isoDay.split('-').map(Number);
  const index = y * 12 + (m - 1) + n;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${pad(month)}-${pad(Math.min(d, lastDay))}`;
}

export const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
export const shortDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
};
export const longMonth = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

/** A timestamp as the page prints it, in India Standard Time: "25 Aug 2026, 12:54 pm". */
export function timestampLabel(iso) {
  if (!iso) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return `${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute} ${parts.dayPeriod.toLowerCase()}`;
}

/** Today's date in India Standard Time. */
export const todayInIndia = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

/* ---------- Delay and cost ---------- */

export function delayLabel(months) {
  if (months === null) return null;
  if (months === 0) return 'On time';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years ? `${years} yr` : '', rest ? `${rest} mo` : ''].filter(Boolean).join(' ');
}

/** Delay = actual opening (or current expected date) against the FIRST announced deadline. Unknown at either end: no delay. */
export function corridorDelay(c) {
  const end = c.opened ?? c.expected;
  if (!c.original || !end) return { delayMonths: null, delayLabel: null };
  const months = Math.max(0, monthsBetween(c.original, end));
  return { delayMonths: months, delayLabel: delayLabel(months) };
}

/** Overrun is only claimed where a revised cost has actually been published. */
export function phaseFigures(p) {
  const revised = p.revisedCr !== null && p.revisedCr !== undefined;
  const currentCr = revised ? p.revisedCr : p.sanctionedCr;
  return {
    currentCr,
    currentYear: revised ? p.revisedYear : p.sanctionedYear,
    overrunCr: revised && p.sanctionedCr !== null ? p.revisedCr - p.sanctionedCr : null,
    overrunPct: revised && p.sanctionedCr ? round((p.revisedCr / p.sanctionedCr - 1) * 100) : null,
    costPerKm: currentCr !== null && p.km ? round(currentCr / p.km) : null,
  };
}

/* ---------- Openings ---------- */

const openingsBetween = (openings, code, start, end) =>
  openings.filter((o) => o.metro === code && o.km !== null && o.date >= start && o.date <= end);

/* ---------- City rollups ---------- */

function cityFigures(metro, baseline, asOf) {
  const code = metro.code;
  const phases = baseline.phases.filter((p) => p.metro === code);
  const corridors = baseline.corridors.filter((c) => c.metro === code);

  const withKm = phases.filter((p) => p.km !== null);
  const sanctionedKm = withKm.length ? round(sum(withKm.map((p) => p.km)), 1) : null;
  const priced = phases.filter((p) => p.km !== null && phaseFigures(p).currentCr !== null);
  const pricedKm = sum(priced.map((p) => p.km));
  const costPerKm = pricedKm ? round(sum(priced.map((p) => phaseFigures(p).currentCr)) / pricedKm) : null;

  const revised = phases.filter((p) => p.revisedCr !== null && p.sanctionedCr !== null);
  const overrunCr = revised.length ? sum(revised.map((p) => p.revisedCr - p.sanctionedCr)) : null;
  const overrunPct = revised.length ? round((sum(revised.map((p) => p.revisedCr)) / sum(revised.map((p) => p.sanctionedCr)) - 1) * 100, 1) : null;

  const delays = corridors.map((c) => ({ c, ...corridorDelay(c) }));
  const known = delays.filter((d) => d.delayMonths !== null);
  const late = known.filter((d) => d.delayMonths > 0);
  const delayMonths = known.length ? sum(late.map((d) => d.delayMonths)) : null;

  const windowStart = addMonths(asOf, -24);
  const opened24 = openingsBetween(baseline.openings, code, windowStart, asOf);

  return {
    code,
    openKm: metro.networkKm,
    stations: metro.networkStations,
    sanctionedKm,
    deliveredPct: metro.networkKm !== null && sanctionedKm ? round((metro.networkKm / sanctionedKm) * 100, 1) : null,
    costPerKm,
    overrunCr,
    overrunPct,
    revisedPhases: revised.length,
    delayMonths,
    lateCorridors: late.length,
    totalCorridors: corridors.length,
    avgDelay: late.length ? round(delayMonths / late.length) : known.length ? 0 : null,
    worstDelay: late.length ? Math.max(...late.map((d) => d.delayMonths)) : known.length ? 0 : null,
    worstCorridor: late.length ? late.reduce((a, b) => (b.delayMonths > a.delayMonths ? b : a)).c : null,
    opened24Km: opened24.length || baseline.openings.some((o) => o.metro === code) ? sum(opened24.map((o) => o.km)) : null,
    opened24,
    windowStart,
  };
}

/* ---------- The rounds: scored ones move the tally, the others are shown for information ---------- */

const km1 = (v) => `${v.toFixed(1)} km`;
const ROUND_VALUE = {
  network: (f) => [f.openKm === null ? null : round(f.openKm, 1), km1],
  stations: (f) => [f.stations, (v) => String(v)],
  opened24: (f) => [f.opened24Km === null ? null : round(f.opened24Km, 1), km1],
  delivered: (f) => [f.deliveredPct, (v) => `${v.toFixed(1)}%`],
  avgDelay: (f) => [f.avgDelay, (v) => `${v} mo`],
  worstDelay: (f) => [f.worstDelay, (v) => `${v} mo`],
  costKm: (f) => [f.costPerKm, (v) => `₹${v.toLocaleString('en-IN')} cr`],
  overrun: (f) => [f.overrunPct, (v) => `${v.toFixed(1)}%`],
};

function side(id, figures) {
  const [value, label] = ROUND_VALUE[id](figures);
  return { value, label: value === null ? UNAVAILABLE : label(value) };
}

/** Higher or lower wins as the round declares; equal displayed values are a draw; a missing value is not scored. */
function winner(direction, blr, maa) {
  if (blr.value === null || maa.value === null) return null;
  if (blr.value === maa.value) return 'draw';
  const blrAhead = direction === 'more' ? blr.value > maa.value : blr.value < maa.value;
  return blrAhead ? 'BLR' : 'MAA';
}

function roundNote(def, figures) {
  if (def.id === 'opened24') {
    const { windowStart } = figures.BLR;
    return `Openings between ${longDate(windowStart)} and ${longDate(figures.asOf)}: wide enough to catch a real opening, narrow enough that nobody coasts on work finished a decade ago.`;
  }
  return def.note;
}

/* ---------- "How each city wins the next round" ---------- */

function nextRound(code, figures, rounds, baseline, cities) {
  const f = figures[code];
  const other = OTHER[code];
  const name = cities[code].name;
  const otherName = cities[other].name;
  const leads = (id) => rounds.find((r) => r.id === id)?.winner === code;
  const lines = [];

  const pending = baseline.corridors
    .filter((c) => c.metro === code && !c.opened && c.expected)
    .map((c) => ({ c, ...corridorDelay(c) }))
    .filter((d) => d.delayMonths > 0)
    .sort((a, b) => a.delayMonths - b.delayMonths);
  if (pending.length) {
    const { c } = pending[0];
    lines.push(
      `${c.name}: first deadline ${longMonth(c.original)}, now expected ${longMonth(c.expected)}. Every month it slips ${
        leads('avgDelay') ? `erodes ${name}’s lead in the delay rounds` : `adds to the delay rounds ${otherName} already leads`
      }.`,
    );
  }

  const theirs = figures[other].deliveredPct;
  if (f.deliveredPct !== null && theirs !== null && f.sanctionedKm && f.openKm !== null) {
    if (!leads('delivered')) {
      const target = round((theirs / 100) * f.sanctionedKm, 1);
      lines.push(`Delivery is within reach: about ${Math.max(1, Math.round(target - f.openKm))} km more in service (${target} km of ${f.sanctionedKm} km) passes ${otherName}’s ${theirs.toFixed(1)}% today.`);
    } else {
      const next = baseline.corridors
        .filter((c) => c.metro === code && !c.opened && c.expected && c.plannedKm !== null && c.phaseIds.length)
        .sort((a, b) => a.expected.localeCompare(b.expected))[0];
      if (next) {
        const openedSoFar = sum(baseline.openings.filter((o) => o.corridorId === next.id && o.km !== null).map((o) => o.km));
        const remaining = round(next.plannedKm - openedSoFar, 1);
        const lifted = round(((f.openKm + remaining) / f.sanctionedKm) * 100, 1);
        lines.push(`${next.name} is due in ${longMonth(next.expected)}. Opening all ${remaining} km would lift delivery from ${f.deliveredPct.toFixed(1)}% to ${lifted.toFixed(1)}% and widen the lead.`);
      }
    }
  }

  if (f.overrunPct !== null) {
    const unbuilt = f.sanctionedKm !== null && f.openKm !== null ? round(f.sanctionedKm - f.openKm, 1) : null;
    const count = ['no', 'one', 'two', 'three', 'four', 'five'][f.revisedPhases] ?? String(f.revisedPhases);
    lines.push(
      `Running ${Math.round(f.overrunPct)}% over budget on the ${count} phase${f.revisedPhases === 1 ? '' : 's'} with a revised cost${
        unbuilt !== null ? `, with ${unbuilt} km sanctioned but not yet carrying anyone` : ''
      }.`,
    );
  }
  return lines;
}

/* ---------- Scrape results on the page ---------- */

const FIELD = { wiki_length_km: 'km', wiki_stations: 'stations', wiki_network_km: 'network_km', wiki_network_stations: 'network_stations' };

/** Scraped figures that did not simply agree with the baseline, in the shape overview.js uses. */
function flags(metrics) {
  return metrics
    .filter((m) => m.confidence !== 'high')
    .map((m) => {
      const isKm = m.metric.endsWith('_km');
      let value = null;
      if (m.value !== null) value = isKm ? `${round(m.value, 1)} km` : String(m.value);
      return { field: FIELD[m.metric] ?? m.metric, value, status: m.confidence === 'unavailable' ? 'unavailable' : 'review', note: m.note };
    });
}

const GAP_FIELDS = [
  ['original_completion_date', (c) => c.original],
  ['planned_length_km', (c) => c.plannedKm],
  ['planned_stations', (c) => c.plannedStations],
];

export function baselineGaps(baseline) {
  return [
    ...baseline.corridors
      .map((c) => ({ metro: c.metro, name: c.name, missing: GAP_FIELDS.filter(([, get]) => get(c) === null).map(([field]) => field) }))
      .filter((g) => g.missing.length),
    ...baseline.phases.filter((p) => p.knownGaps?.length).map((p) => ({ metro: p.metro, name: p.name, missing: p.knownGaps })),
  ];
}

/* ---------- Timeline ---------- */

export function timeline(baseline, asOf, months) {
  const end = asOf.slice(0, 7);
  const startDay = `${addMonths(`${end}-01`, -(months - 1))}`;
  const series = [];
  const running = { BLR: { km: 0, stations: 0 }, MAA: { km: 0, stations: 0 } };
  for (let i = 0; i < months; i += 1) {
    const month = addMonths(startDay, i).slice(0, 7);
    const entry = { month };
    for (const code of CODES) {
      const inMonth = baseline.openings.filter((o) => o.metro === code && o.km !== null && o.date.startsWith(month) && o.date <= asOf);
      const km = round(sum(inMonth.map((o) => o.km)), 2);
      const stations = sum(inMonth.map((o) => o.stations ?? 0));
      running[code].km = round(running[code].km + km, 2);
      running[code].stations += stations;
      entry[code] = { km, stations, cumulativeKm: running[code].km, cumulativeStations: running[code].stations };
    }
    series.push(entry);
  }
  const window = (n) =>
    Object.fromEntries(CODES.map((code) => [code, round(sum(openingsBetween(baseline.openings, code, addMonths(asOf, -n), asOf).map((o) => o.km)), 2)]));
  return {
    months,
    start: series[0].month,
    end,
    series,
    openings: baseline.openings.filter((o) => o.km !== null && o.date >= startDay && o.date <= asOf).sort((a, b) => b.date.localeCompare(a.date)),
    rolling: { 12: window(12), 24: window(24), 36: window(36) },
  };
}

/* ---------- The whole page ---------- */

/**
 * @param baseline { curatedAt, metros, corridors, phases, openings, lineColors, rounds, rules, generatedFrom }
 * @param scrape   { lastRun, sources, metrics, news } (all may be empty)
 * @param options  { asOf: 'YYYY-MM-DD', months, now: Date }
 */
export function buildOverview(baseline, scrape, { asOf = baseline.curatedAt, months = 36, now = new Date() } = {}) {
  const cities = Object.fromEntries(baseline.metros.map((m) => [m.code, m]));
  const figures = Object.fromEntries(baseline.metros.map((m) => [m.code, cityFigures(m, baseline, asOf)]));
  figures.asOf = asOf;

  const ROUNDS = baseline.rounds.map((def) => {
    const blr = side(def.id, figures.BLR);
    const maa = side(def.id, figures.MAA);
    const round = { id: def.id, name: def.name, direction: def.direction, winner: winner(def.direction, blr, maa), blr, maa, note: roundNote(def, figures) };
    return def.scored === false ? { ...round, scored: false } : round;
  });
  const scored = ROUNDS.filter((r) => r.scored !== false && r.winner !== null);
  const draws = scored.filter((r) => r.winner === 'draw').length;
  const SCORE = {
    blr: scored.filter((r) => r.winner === 'BLR').length + draws / 2,
    maa: scored.filter((r) => r.winner === 'MAA').length + draws / 2,
    draws,
    rounds: scored.length,
  };

  const metrics = scrape.metrics ?? [];
  const CITIES = Object.fromEntries(
    baseline.metros.map((m) => {
      const f = figures[m.code];
      const o = figures[OTHER[m.code]];
      const city = {
        code: m.code,
        name: m.name,
        system: m.system,
        agency: m.agency,
        opened: m.opened,
        color: m.color,
        fill: m.fill,
        overrunCr: f.overrunCr,
        overrunPct: f.overrunPct,
        yearsLate: f.delayMonths === null ? null : round(f.delayMonths / 12, 1),
        delayMonths: f.delayMonths,
        openKm: f.openKm,
        sanctionedKm: f.sanctionedKm,
        costPerKm: f.costPerKm,
        stations: f.stations,
        lateCorridors: f.lateCorridors,
        totalCorridors: f.totalCorridors,
        worse: {
          overrun: f.overrunCr !== null && o.overrunCr !== null && f.overrunCr > o.overrunCr,
          delay: f.delayMonths !== null && o.delayMonths !== null && f.delayMonths > o.delayMonths,
        },
      };
      const cityFlags = flags(metrics.filter((x) => x.metro === m.code && x.lineId === null));
      if (cityFlags.length) city.scrape = cityFlags;
      return [m.code, city];
    }),
  );

  const known = (key) => CODES.every((c) => figures[c][key] !== null);
  const COMBINED = {
    overrunCr: known('overrunCr') ? figures.BLR.overrunCr + figures.MAA.overrunCr : null,
    yearsLate: known('delayMonths') ? round((figures.BLR.delayMonths + figures.MAA.delayMonths) / 12, 1) : null,
    opened24mKm: known('opened24Km') ? round(figures.BLR.opened24Km + figures.MAA.opened24Km, 1) : null,
    sanctionedCrLakh: round(sum(baseline.phases.filter((p) => p.sanctionedCr !== null).map((p) => p.sanctionedCr)) / 100000, 2),
    currentCrLakh: round(sum(baseline.phases.map((p) => phaseFigures(p).currentCr).filter((v) => v !== null)) / 100000, 2),
  };

  const PHASES = baseline.phases.map((p) => {
    const d = phaseFigures(p);
    return {
      id: p.id,
      metro: p.metro,
      name: p.name,
      km: p.km,
      sanctionedCr: p.sanctionedCr,
      sanctionedYear: p.sanctionedYear,
      currentCr: d.currentCr,
      currentYear: d.currentYear,
      overrunPct: d.overrunPct,
      costPerKm: d.costPerKm,
      stillRising: p.stillRising,
      note: p.sourceNote,
    };
  });

  const CORRIDORS = baseline.corridors.map((c) => {
    const corridor = {
      id: c.id,
      metro: c.metro,
      name: c.name,
      terminals: c.terminals,
      phase: c.phase,
      status: c.status,
      plannedKm: c.plannedKm,
      plannedStations: c.plannedStations,
      original: c.original,
      expected: c.expected,
      opened: c.opened,
      ...corridorDelay(c),
      source: c.sourceUrl,
    };
    const lineFlags = flags(metrics.filter((m) => m.lineId === c.id));
    if (lineFlags.length) corridor.scrape = lineFlags;
    corridor.note = c.sourceNote;
    return corridor;
  });

  const OPENINGS = [...baseline.openings]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((o) => ({ metro: o.metro, line: o.line, name: o.name, date: o.date, stations: o.stations, km: o.km }));

  const SCRAPED_LABEL = timestampLabel(scrape.lastRun?.finishedAt ?? null);
  const SOURCES = (scrape.sources ?? []).map((s) => ({
    id: s.id,
    metro: s.metro,
    url: s.url,
    role: s.role,
    last: timestampLabel(s.fetchedAt ?? null),
    status: s.status ?? 'not yet scraped',
    detail: s.detail ?? null,
  }));

  const counts = { high: 0, low: 0, unchecked: 0, unavailable: 0 };
  for (const m of metrics) counts[m.confidence] += 1;
  const RULES = [...baseline.rules];
  if (SCRAPED_LABEL) {
    RULES.push(
      `The sources were last scraped on ${SCRAPED_LABEL}. Of the figures read there, ${counts.high} agree with the baseline, ${counts.low + counts.unchecked} are flagged for review and ${counts.unavailable} could not be read.`,
    );
  }

  const HEADLINES = [...(scrape.news ?? [])]
    .sort((a, b) => (b.published ?? '').localeCompare(a.published ?? ''))
    .slice(0, 10)
    .map((n) => ({ metro: n.metro, title: n.title, outlet: n.outlet, date: n.published, signal: n.signal, url: n.url }));

  return {
    UPDATED_AT: asOf,
    UPDATED_LABEL: shortDate(asOf),
    SCRAPED_LABEL,
    CITIES,
    COMBINED,
    SCORE,
    ROUNDS,
    NEXT_ROUND: Object.fromEntries(CODES.map((code) => [code, nextRound(code, figures, ROUNDS, baseline, cities)])),
    PHASES,
    LINE_COLORS: baseline.lineColors,
    CORRIDORS,
    OPENINGS,
    SOURCES,
    RULES,
    HEADLINES,
    GAPS: baselineGaps(baseline),
    TIMELINE: timeline(baseline, asOf, months),
    meta: {
      source: 'api',
      asOf,
      curatedAt: baseline.curatedAt,
      generatedAt: now.toISOString(),
      lastScrape: scrape.lastRun ?? null,
      tolerancePct: TOLERANCE_PCT,
      scrapedFigures: counts,
      generatedFrom: baseline.generatedFrom ?? null,
    },
  };
}

export { cityFigures };
