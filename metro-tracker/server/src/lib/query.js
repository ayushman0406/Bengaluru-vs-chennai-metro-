import { getMeta } from '../db/index.js';
import { SOURCES } from '../scrapers/sources.js';
import { todayInIndia } from './dates.js';
import { CODES, baselineGaps, buildOverview, cityFigures, corridorDelay, phaseFigures, timeline } from './overview.js';
import { check } from './readings.js';
import { findings } from './review.js';

/* Reads the database into the plain objects lib/overview.js computes from, and builds each
   endpoint's payload. */

const parseJson = (text, fallback) => (text ? JSON.parse(text) : fallback);

/** The curated baseline, in the same shape as seed.json + costs.json. */
export function loadBaseline(db) {
  const metros = db.all('SELECT * FROM metros ORDER BY sort').map((m) => ({
    code: m.code,
    name: m.name,
    system: m.system,
    agency: m.agency,
    opened: m.opened,
    color: m.color,
    fill: m.fill,
    networkKm: m.network_km,
    networkStations: m.network_stations,
    sourceUrl: m.source_url,
    sourceNote: m.source_note,
  }));
  const phases = db.all('SELECT * FROM phases ORDER BY sort').map((p) => ({
    id: p.id,
    metro: p.metro,
    name: p.name,
    km: p.km,
    sanctionedCr: p.sanctioned_cr,
    sanctionedYear: p.sanctioned_year,
    revisedCr: p.revised_cr,
    revisedYear: p.revised_year,
    stillRising: Boolean(p.still_rising),
    knownGaps: parseJson(p.known_gaps, []),
    sourceUrl: p.source_url,
    sourceNote: p.source_note,
  }));
  const corridors = db
    .all('SELECT l.*, b.* FROM lines l JOIN line_baseline b ON b.line_id = l.id ORDER BY l.sort')
    .map((c) => ({
      id: c.id,
      metro: c.metro,
      name: c.name,
      terminals: c.terminals,
      phase: c.phase_label,
      phaseIds: parseJson(c.phase_ids, []),
      status: c.status,
      plannedKm: c.planned_km,
      plannedStations: c.planned_stations,
      original: c.original_date,
      expected: c.expected_date,
      opened: c.opened_date,
      color: c.color,
      sourceUrl: c.source_url,
      sourceNote: c.source_note,
      wikipedia: parseJson(c.wikipedia_match, null),
    }));
  const openings = db.all('SELECT * FROM station_events ORDER BY date DESC, id').map((o) => ({
    metro: o.metro,
    corridorId: o.line_id,
    line: o.line_name,
    name: o.name,
    date: o.date,
    stations: o.stations,
    km: o.km,
    sourceUrl: o.source_url,
    sourceNote: o.source_note,
  }));
  return {
    curatedAt: getMeta(db, 'curated_at'),
    generatedFrom: getMeta(db, 'generated_from'),
    seededAt: getMeta(db, 'seeded_at'),
    rounds: getMeta(db, 'rounds', []),
    rules: getMeta(db, 'rules', []),
    kept: getMeta(db, 'kept', []),
    lineColors: getMeta(db, 'line_colors', {}),
    metros,
    phases,
    corridors,
    openings,
  };
}

const runRow = (r) => (r ? { id: r.id, startedAt: r.started_at, finishedAt: r.finished_at, trigger: r.trigger, status: r.status, summary: parseJson(r.summary, null) } : null);

export const lastRun = (db) => runRow(db.get("SELECT * FROM scrape_runs WHERE status <> 'running' ORDER BY id DESC LIMIT 1"));

/** The latest snapshot of every registered source, merged with the registry entry. */
export function sourceStatuses(db) {
  return SOURCES.map((s) => {
    const snap = db.get('SELECT * FROM snapshots WHERE source_id = ? ORDER BY id DESC LIMIT 1', s.id);
    return {
      id: s.id,
      metro: s.metro,
      url: snap?.url ?? s.urls[0],
      role: s.role,
      fetchedAt: snap?.fetched_at ?? null,
      status: snap?.status ?? null,
      detail: snap?.detail ?? null,
      httpStatus: snap?.http_status ?? null,
      items: snap?.items ?? null,
      runId: snap?.run_id ?? null,
    };
  });
}

/** When each source was last tried, how that went, and how many times in a row it has failed. */
export function sourceHistory(db) {
  return SOURCES.map(({ id }) => {
    const last = db.get('SELECT fetched_at, status FROM snapshots WHERE source_id = ? ORDER BY id DESC LIMIT 1', id);
    const { n } = db.get(
      "SELECT COUNT(*) AS n FROM snapshots WHERE source_id = ? AND id > COALESCE((SELECT MAX(id) FROM snapshots WHERE source_id = ? AND status <> 'error'), 0)",
      id, id,
    );
    return { id, triedAt: last?.fetched_at ?? null, status: last?.status ?? null, failures: n };
  });
}

const LATEST_READ = "s.id IN (SELECT MAX(id) FROM snapshots WHERE status = 'ok' GROUP BY source_id)";

/**
 * Scraped figures from each source's latest successful read; a failed fetch keeps the last ones, dated.
 * They are checked here against the baseline as it stands now, not as it stood when they were read, so
 * correcting a figure settles its flag at once.
 */
export function latestMetrics(db, baseline = loadBaseline(db)) {
  return db
    .all(`SELECT m.*, s.fetched_at, s.source_id, s.url FROM line_metrics m JOIN snapshots s ON s.id = m.snapshot_id WHERE ${LATEST_READ} ORDER BY m.id`)
    .map((m) => {
      const value = m.value_text ?? m.value;
      return {
        sourceId: m.source_id,
        metro: m.metro,
        lineId: m.line_id,
        metric: m.metric,
        value,
        raw: m.raw,
        ...check(baseline, { metro: m.metro, lineId: m.line_id, metric: m.metric, value, reason: m.note }),
        fetchedAt: m.fetched_at,
        url: m.url,
      };
    });
}

/** When each article the figures come from was last read successfully, oldest first. */
export const lastReads = (db) => db.all(`SELECT DISTINCT s.fetched_at FROM snapshots s JOIN line_metrics m ON m.snapshot_id = s.id WHERE ${LATEST_READ} ORDER BY s.fetched_at`).map((r) => r.fetched_at);

/** Every section of line in each source's latest successful read, with the date it opened or is due. */
export function latestSections(db) {
  return db
    .all(`SELECT c.*, s.fetched_at, s.source_id, s.url FROM sections c JOIN snapshots s ON s.id = c.snapshot_id WHERE ${LATEST_READ} ORDER BY c.id`)
    .map((c) => ({ sourceId: c.source_id, metro: c.metro, lineId: c.line_id, line: c.line, name: c.name, km: c.km, stations: c.stations, opens: c.opens, raw: c.raw, fetchedAt: c.fetched_at, url: c.url }));
}

/** Everything the sources say that the page does not, whether or not a person has looked into it. */
export const differences = (db, baseline = loadBaseline(db)) => findings({ baseline, metrics: latestMetrics(db, baseline), sections: latestSections(db) });

/** The differences still waiting for a person to accept them or keep the page's figure. */
export const review = (db, baseline) => differences(db, baseline).filter((f) => !f.kept);

export function news(db, { metro = null, limit = 20 } = {}) {
  const rows = metro
    ? db.all('SELECT * FROM news_items WHERE metro = ? ORDER BY published IS NULL, published DESC, id DESC LIMIT ?', metro, limit)
    : db.all('SELECT * FROM news_items ORDER BY published IS NULL, published DESC, id DESC LIMIT ?', limit);
  return rows.map((n) => ({ metro: n.metro, title: n.title, outlet: n.outlet, url: n.url, published: n.published, signal: n.signal, sourceId: n.source_id }));
}

export function scrapeState(db, baseline = loadBaseline(db)) {
  return {
    readAt: lastReads(db).at(-1) ?? null,
    lastRun: lastRun(db),
    sources: sourceStatuses(db),
    metrics: latestMetrics(db, baseline),
    review: differences(db, baseline),
    news: news(db, { limit: 50 }),
  };
}

/** `?asOf=` accepts YYYY-MM-DD or "today"; by default figures are computed as of the day they were curated. */
export function resolveAsOf(param, baseline) {
  if (!param) return baseline.curatedAt;
  if (param === 'today') return todayInIndia();
  if (/^\d{4}-\d{2}-\d{2}$/.test(param) && !Number.isNaN(Date.parse(param))) return param;
  throw Object.assign(new Error('asOf must be YYYY-MM-DD or "today"'), { status: 400 });
}

/* ---------- Endpoint payloads ---------- */

export function overview(db, { asOf, months = 36 } = {}) {
  const baseline = loadBaseline(db);
  return buildOverview(baseline, scrapeState(db, baseline), { asOf: resolveAsOf(asOf, baseline), months });
}

function lineDetail(c, metrics) {
  return {
    id: c.id,
    name: c.name,
    terminals: c.terminals,
    phase: c.phase,
    phaseIds: c.phaseIds,
    color: c.color,
    baseline: {
      status: c.status,
      plannedKm: c.plannedKm,
      plannedStations: c.plannedStations,
      original: c.original,
      expected: c.expected,
      opened: c.opened,
      sourceUrl: c.sourceUrl,
      sourceNote: c.sourceNote,
    },
    delay: corridorDelay(c),
    scraped: metrics.filter((m) => m.lineId === c.id),
  };
}

function metroSummary(baseline, code, asOf, metrics) {
  const m = baseline.metros.find((x) => x.code === code);
  const f = cityFigures(m, baseline, asOf);
  const t12 = timeline(baseline, asOf, 12);
  return {
    code,
    name: m.name,
    system: m.system,
    agency: m.agency,
    operational: { km: m.networkKm, stations: m.networkStations, sourceUrl: m.sourceUrl, sourceNote: m.sourceNote },
    sanctionedKm: f.sanctionedKm,
    deliveredPct: f.deliveredPct,
    delay: {
      totalMonths: f.delayMonths,
      lateCorridors: f.lateCorridors,
      totalCorridors: f.totalCorridors,
      averageMonths: f.avgDelay,
      worst: f.worstCorridor ? { id: f.worstCorridor.id, name: f.worstCorridor.name, months: f.worstDelay } : null,
    },
    cost: {
      sanctionedCr: baseline.phases.filter((p) => p.metro === code).reduce((s, p) => s + (p.sanctionedCr ?? 0), 0),
      currentCr: baseline.phases.filter((p) => p.metro === code).reduce((s, p) => s + (phaseFigures(p).currentCr ?? 0), 0),
      overrunCr: f.overrunCr,
      overrunPct: f.overrunPct,
      phasesWithRevisedCost: f.revisedPhases,
      costPerKm: f.costPerKm,
    },
    last12Months: { km: t12.rolling[12][code], openings: t12.openings.filter((o) => o.metro === code) },
    last24Months: { km: f.opened24Km, since: f.windowStart, openings: f.opened24 },
    scraped: metrics.filter((x) => x.metro === code && x.lineId === null),
  };
}

export function metros(db, { asOf } = {}) {
  const baseline = loadBaseline(db);
  const day = resolveAsOf(asOf, baseline);
  const metrics = latestMetrics(db, baseline);
  return { asOf: day, metros: CODES.map((code) => metroSummary(baseline, code, day, metrics)) };
}

export function lines(db, code) {
  const baseline = loadBaseline(db);
  if (!baseline.metros.some((m) => m.code === code)) return null;
  const metrics = latestMetrics(db, baseline);
  return { metro: code, lines: baseline.corridors.filter((c) => c.metro === code).map((c) => lineDetail(c, metrics)) };
}

export function compare(db, { asOf } = {}) {
  const baseline = loadBaseline(db);
  const day = resolveAsOf(asOf, baseline);
  const metrics = latestMetrics(db, baseline);
  return {
    asOf: day,
    metros: CODES.map((code) => ({
      ...metroSummary(baseline, code, day, metrics),
      lines: baseline.corridors.filter((c) => c.metro === code).map((c) => lineDetail(c, metrics)),
    })),
  };
}

export function phases(db) {
  return loadBaseline(db).phases.map((p) => ({ ...p, ...phaseFigures(p), hasRevisedCost: p.revisedCr !== null }));
}

export function delays(db) {
  return loadBaseline(db)
    .corridors.map((c) => ({ id: c.id, metro: c.metro, name: c.name, status: c.status, original: c.original, expected: c.expected, opened: c.opened, ...corridorDelay(c), source: c.sourceUrl, note: c.sourceNote }))
    .sort((a, b) => (b.delayMonths ?? -1) - (a.delayMonths ?? -1));
}

export function timelinePayload(db, { months = 12, asOf } = {}) {
  const baseline = loadBaseline(db);
  return timeline(baseline, resolveAsOf(asOf, baseline), months);
}

export function sources(db) {
  const baseline = loadBaseline(db);
  const metrics = latestMetrics(db, baseline);
  const lineName = Object.fromEntries(baseline.corridors.map((c) => [c.id, c.name]));
  const missingSourceUrls = [
    ...baseline.metros.filter((m) => !m.sourceUrl).map((m) => ({ kind: 'network total', metro: m.code, name: m.name })),
    ...baseline.phases.filter((p) => !p.sourceUrl).map((p) => ({ kind: 'phase cost', metro: p.metro, name: p.name })),
    ...baseline.corridors.filter((c) => !c.sourceUrl).map((c) => ({ kind: 'corridor', metro: c.metro, name: c.name })),
    ...baseline.openings.filter((o) => !o.sourceUrl).map((o) => ({ kind: 'opening', metro: o.metro, name: o.name })),
  ];
  return {
    curatedAt: baseline.curatedAt,
    generatedFrom: baseline.generatedFrom,
    lastRun: lastRun(db),
    sources: sourceStatuses(db),
    flagged: metrics.filter((m) => m.confidence !== 'high').map((m) => ({ ...m, line: m.lineId ? lineName[m.lineId] ?? m.lineId : null })),
    agreed: metrics.filter((m) => m.confidence === 'high').length,
    gaps: baselineGaps(baseline),
    missingSourceUrls,
  };
}

export function reviewPayload(db) {
  const all = differences(db);
  return { readAt: lastReads(db).at(-1) ?? null, waiting: all.filter((f) => !f.kept), kept: all.filter((f) => f.kept) };
}

export function health(db) {
  const baseline = loadBaseline(db);
  const run = db.get('SELECT * FROM scrape_runs ORDER BY id DESC LIMIT 1');
  return { ok: true, curatedAt: baseline.curatedAt, seededAt: baseline.seededAt, lastUpdated: lastReads(db).at(-1) ?? baseline.seededAt, waiting: review(db, baseline).length, lastScrapeRun: runRow(run) };
}
