import { config } from '../config.js';
import { assertReady, openDb } from '../db/index.js';
import { isMain } from '../lib/cli.js';
import { createHttp } from '../lib/http.js';
import { checkNote, crossCheck } from '../lib/parse.js';
import { loadBaseline } from '../lib/query.js';
import { parseRss } from './news.js';
import { parseBmrclNews, parseCmrlPressReleases } from './official.js';
import { SOURCES } from './sources.js';
import { articleHtml, parseWikipediaArticle } from './wikipedia.js';

/* One scrape pass: every source in turn, each request paced and checked against robots.txt.
   Results are appended (a scrape_runs row, one snapshot per source, its figures and headlines);
   the curated baseline is only ever read here, never written. */

const count = (n) => n.toLocaleString('en-IN');

/** Builds the line_metrics rows for one Wikipedia article: network totals plus every corridor of that metro. */
function wikipediaMetrics(parsed, metro, baseline) {
  const rows = [];
  const add = (lineId, metric, value, raw, base, unit, reason) => {
    const { confidence, diffPct } = crossCheck(value, base);
    rows.push({ metro: metro.code, lineId, metric, value, raw: raw ?? null, baseline: base, diffPct, confidence, note: checkNote({ value, baseline: base, confidence, diffPct, unit, reason }) });
  };
  const noTotal = 'the infobox gave no operational figure';
  add(null, 'wiki_network_km', parsed.network.km, parsed.network.rawKm, metro.networkKm, 'km', noTotal);
  add(null, 'wiki_network_stations', parsed.network.stations, parsed.network.rawStations, metro.networkStations, 'stations', noTotal);
  for (const result of parsed.corridors) {
    const corridor = baseline.corridors.find((c) => c.id === result.id);
    add(corridor.id, 'wiki_length_km', result.km, result.rawKm, corridor.plannedKm, 'km', result.reason);
    add(corridor.id, 'wiki_stations', result.stations, result.rawStations, corridor.plannedStations, 'stations', result.reason);
  }
  return rows;
}

async function scrapeWikipedia(source, { http, baseline }) {
  const skipped = [];
  let url = null;
  for (const candidate of source.urls) {
    const verdict = await http.permission(candidate);
    if (verdict.allowed) {
      url = candidate;
      break;
    }
    skipped.push(verdict.reason);
  }
  if (!url) return { url: source.urls[0], status: 'blocked', detail: skipped.join('; ') };

  const res = await http.get(url);
  if (!res.ok) return { url, res, status: 'error', detail: res.error ?? `HTTP ${res.status}` };
  const metro = baseline.metros.find((m) => m.code === source.metro);
  const parsed = parseWikipediaArticle(articleHtml(res.text), baseline.corridors.filter((c) => c.metro === source.metro));
  const metrics = wikipediaMetrics(parsed, metro, baseline);
  const by = (c) => metrics.filter((m) => m.confidence === c).length;
  const read = metrics.length - by('unavailable');
  const via = skipped.length ? ` Read the article page because the parse API is off limits: ${skipped[0]}.` : '';
  return {
    url,
    res,
    status: read ? 'ok' : 'empty',
    items: read,
    detail: `${read} of ${metrics.length} metrics read: ${by('high')} agree with the baseline, ${by('low') + by('unchecked')} need review, ${by('unavailable')} unavailable.${via}`,
    metrics,
  };
}

const PARSERS = {
  cmrl: { parse: parseCmrlPressReleases, noun: 'press releases' },
  bmrcl: { parse: parseBmrclNews, noun: 'news items' },
  rss: { parse: (body, url, metro) => parseRss(body, metro), noun: 'headlines', accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.5' },
};

async function scrapeListing(source, { http }) {
  const { parse, noun, accept } = PARSERS[source.kind];
  const url = source.urls[0];
  const res = await http.get(url, accept ? { accept } : undefined);
  if (res.blocked) return { url, status: 'blocked', detail: res.reason };
  if (!res.ok) return { url, res, status: 'error', detail: res.error ?? `HTTP ${res.status}` };
  const { items, note } = parse(res.text, res.url, source.metro);
  return {
    url,
    res,
    status: items.length ? 'ok' : 'empty',
    items: items.length,
    detail: items.length ? `${count(items.length)} ${noun} parsed` : `0 ${noun} parsed${note ? `: ${note}` : ''}`,
    news: items,
  };
}

function record(db, runId, source, result) {
  return db.transaction(() => {
    const { lastInsertRowid: snapshotId } = db.run(
      `INSERT INTO snapshots (run_id, source_id, metro, url, fetched_at, http_status, status, detail, items, bytes, content_sha256)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      runId, source.id, source.metro, result.res?.url ?? result.url, result.res?.fetchedAt ?? new Date().toISOString(),
      result.res?.status ?? null, result.status, result.detail, result.items ?? 0, result.res?.bytes ?? null, result.res?.sha256 ?? null,
    );
    for (const m of result.metrics ?? []) {
      db.run(
        'INSERT INTO line_metrics (snapshot_id, metro, line_id, metric, value, raw, baseline, diff_pct, confidence, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        snapshotId, m.metro, m.lineId, m.metric, m.value, m.raw, m.baseline, Number.isFinite(m.diffPct) ? m.diffPct : null, m.confidence, m.note,
      );
    }
    for (const n of result.news ?? []) {
      db.run(
        `INSERT INTO news_items (source_id, metro, title, outlet, url, published, signal, first_seen_run, last_seen_run)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (source_id, url, title) DO UPDATE SET last_seen_run = excluded.last_seen_run, signal = excluded.signal,
           published = COALESCE(news_items.published, excluded.published)`,
        source.id, n.metro, n.title, n.outlet, n.url, n.published, n.signal, runId, runId,
      );
    }
    return snapshotId;
  });
}

const STALE_RUN_MS = 30 * 60 * 1000;
let inProcess = null;

/**
 * Runs one scrape pass. Only one pass runs at a time, in this process or (via the scrape_runs table)
 * any other process using the same database.
 */
export function runScrape(db, { trigger = 'cli', http = null, log = () => {} } = {}) {
  if (inProcess) return inProcess;
  inProcess = (async () => {
    const running = db.get("SELECT id, started_at FROM scrape_runs WHERE status = 'running' ORDER BY id DESC LIMIT 1");
    if (running && Date.now() - Date.parse(running.started_at) < STALE_RUN_MS) {
      return { skipped: true, reason: `scrape run ${running.id} started at ${running.started_at} is still running` };
    }
    db.run("UPDATE scrape_runs SET status = 'abandoned', finished_at = ? WHERE status = 'running'", new Date().toISOString());

    const client = http ?? createHttp({ userAgent: config.httpUserAgent, timeoutMs: config.httpTimeoutMs, minIntervalMs: config.httpMinIntervalMs, log });
    const baseline = loadBaseline(db);
    const startedAt = new Date().toISOString();
    const { lastInsertRowid: runId } = db.run("INSERT INTO scrape_runs (started_at, trigger, status) VALUES (?, ?, 'running')", startedAt, trigger);

    const results = [];
    for (const source of SOURCES) {
      log(`- ${source.id}: ${source.urls[0]}`);
      let result;
      try {
        result = source.kind === 'wikipedia' ? await scrapeWikipedia(source, { http: client, baseline }) : await scrapeListing(source, { http: client });
      } catch (err) {
        result = { url: source.urls[0], status: 'error', detail: `scraper failed: ${err.message}` };
      }
      record(db, runId, source, result);
      results.push({ id: source.id, status: result.status, detail: result.detail, metrics: result.metrics ?? [] });
      log(`  ${result.status}: ${result.detail}`);
    }

    const errored = results.filter((r) => r.status === 'error').length;
    const fetched = results.filter((r) => r.status === 'ok' || r.status === 'empty').length;
    const status = fetched === 0 ? 'failed' : errored ? 'partial' : 'ok';
    const summary = Object.fromEntries(results.map((r) => [r.id, { status: r.status, detail: r.detail }]));
    db.run('UPDATE scrape_runs SET finished_at = ?, status = ?, summary = ? WHERE id = ?', new Date().toISOString(), status, JSON.stringify(summary), runId);
    return { runId, status, results };
  })().finally(() => {
    inProcess = null;
  });
  return inProcess;
}

if (isMain(import.meta.url)) {
  const db = openDb(config.dbPath);
  try {
    assertReady(db);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  console.log(`Scraping ${SOURCES.length} sources, one request at a time (at least ${config.httpMinIntervalMs} ms apart per host)…`);
  const outcome = await runScrape(db, { trigger: 'cli', log: (line) => console.log(line) });
  if (outcome.skipped) {
    console.log(`Skipped: ${outcome.reason}.`);
  } else {
    const flagged = outcome.results.flatMap((r) => r.metrics).filter((m) => m.confidence === 'low' || m.confidence === 'unchecked');
    console.log(`\nRun ${outcome.runId}: ${outcome.status}.`);
    if (flagged.length) {
      console.log('Needs review:');
      for (const m of flagged) console.log(`  ${m.metro} ${m.lineId ?? 'network'} ${m.metric}: ${m.note}`);
    }
  }
  db.close();
  process.exit(outcome.status === 'failed' ? 2 : 0);
}
