import { config } from '../config.js';
import { openDb } from '../db/index.js';
import { isMain } from '../lib/cli.js';
import { createHttp } from '../lib/http.js';
import { loadBaseline, review } from '../lib/query.js';
import { bringUpToDate } from '../ready.js';
import { check } from '../lib/readings.js';
import { parseRss } from './news.js';
import { parseBmrclNews, parseCmrlPressReleases } from './official.js';
import { SOURCES } from './sources.js';
import { articleHtml, parseWikipediaArticle } from './wikipedia.js';

/* One scrape pass: every source in turn, each request paced and checked against robots.txt.
   Results are appended (a scrape_runs row, one snapshot per source, its figures and headlines);
   the curated baseline is only ever read here, never written. */

const count = (n) => n.toLocaleString('en-IN');

/** The line_metrics rows for one Wikipedia article: network totals plus every corridor of that metro. */
function wikipediaMetrics(parsed, metro, baseline) {
  const row = (lineId, metric, value, raw, reason) => ({ metro, lineId, metric, value, raw: raw ?? null, ...check(baseline, { metro, lineId, metric, value, reason }) });
  const noTotal = 'the infobox gave no operational figure';
  return [
    row(null, 'wiki_network_km', parsed.network.km, parsed.network.rawKm, noTotal),
    row(null, 'wiki_network_stations', parsed.network.stations, parsed.network.rawStations, noTotal),
    ...parsed.corridors.flatMap((c) => [
      row(c.id, 'wiki_length_km', c.km, c.rawKm, c.reason),
      row(c.id, 'wiki_stations', c.stations, c.rawStations, c.reason),
      row(c.id, 'wiki_completes', c.completes, c.rawWhen, c.reason ?? 'the table does not date every section'),
    ]),
  ];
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
    if (verdict.unreachable) return { url: candidate, status: 'error', detail: verdict.reason };
    skipped.push(verdict.reason);
  }
  if (!url) return { url: source.urls[0], status: 'blocked', detail: skipped.join('; ') };

  const res = await http.get(url);
  if (!res.ok) return { url, res, status: 'error', detail: res.error ?? `HTTP ${res.status}` };
  const parsed = parseWikipediaArticle(articleHtml(res.text), baseline.corridors.filter((c) => c.metro === source.metro));
  const metrics = wikipediaMetrics(parsed, source.metro, baseline);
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
    sections: parsed.sections,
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
  if (res.blocked) return { url, status: res.unreachable ? 'error' : 'blocked', detail: res.reason };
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
      const dated = m.metric === 'wiki_completes';
      db.run(
        'INSERT INTO line_metrics (snapshot_id, metro, line_id, metric, value, value_text, raw, baseline, diff_pct, confidence, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        snapshotId, m.metro, m.lineId, m.metric, dated ? null : m.value, dated ? m.value : null, m.raw, dated ? null : m.baseline, Number.isFinite(m.diffPct) ? m.diffPct : null, m.confidence, m.note,
      );
    }
    for (const c of result.sections ?? []) {
      db.run(
        'INSERT INTO sections (snapshot_id, metro, line_id, line, name, km, stations, opens, raw) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        snapshotId, source.metro, c.lineId, c.line, c.name, c.km, c.stations, c.opens, c.raw,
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

/** Whether another process is still working on this pass, rather than having died in the middle of it. */
function stillRunning({ pid, started_at: startedAt }) {
  if (Date.now() - Date.parse(startedAt) >= STALE_RUN_MS || pid === process.pid) return false;
  if (!pid) return true;
  try {
    process.kill(pid, 0); // signal 0 only asks whether the process exists
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

/**
 * Runs one scrape pass over every source, or over the ids in `only`. Only one pass runs at a time, in
 * this process or (via the scrape_runs table) any other process using the same database. `fresh` in the
 * outcome is what the sources now say that they did not before.
 */
export function runScrape(db, { trigger = 'cli', only = null, http = null, log = () => {} } = {}) {
  if (inProcess) return inProcess;
  inProcess = (async () => {
    const running = db.get("SELECT id, pid, started_at FROM scrape_runs WHERE status = 'running' ORDER BY id DESC LIMIT 1");
    if (running && stillRunning(running)) {
      return { skipped: true, reason: `scrape run ${running.id} started at ${running.started_at} is still running` };
    }
    db.run("UPDATE scrape_runs SET status = 'abandoned', finished_at = ? WHERE status = 'running'", new Date().toISOString());

    const client = http ?? createHttp({ userAgent: config.httpUserAgent, timeoutMs: config.httpTimeoutMs, minIntervalMs: config.httpMinIntervalMs, log });
    const baseline = loadBaseline(db);
    const startedAt = new Date().toISOString();
    const { lastInsertRowid: runId } = db.run("INSERT INTO scrape_runs (started_at, trigger, pid, status) VALUES (?, ?, ?, 'running')", startedAt, trigger, process.pid);

    const said = (f) => `${f.id} ${f.source}`;
    const before = new Set(review(db, baseline).map(said));
    const results = [];
    for (const source of SOURCES.filter((s) => !only || only.includes(s.id))) {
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
    const status = errored === 0 ? 'ok' : errored < results.length ? 'partial' : 'failed';
    const summary = Object.fromEntries(results.map((r) => [r.id, { status: r.status, detail: r.detail }]));
    db.run('UPDATE scrape_runs SET finished_at = ?, status = ?, summary = ? WHERE id = ?', new Date().toISOString(), status, JSON.stringify(summary), runId);
    return { runId, status, results, fresh: review(db, baseline).filter((f) => !before.has(said(f))) };
  })().finally(() => {
    inProcess = null;
  });
  return inProcess;
}

if (isMain(import.meta.url)) {
  const db = openDb(config.dbPath);
  const { problem } = await bringUpToDate(db);
  if (problem) console.warn(problem);
  console.log(`Reading ${SOURCES.length} sources, one request at a time (at least ${config.httpMinIntervalMs} ms apart per site)…`);
  const outcome = await runScrape(db, { trigger: 'cli', log: (line) => console.log(line) });
  if (outcome.skipped) {
    console.log(`Skipped: ${outcome.reason}.`);
  } else {
    console.log(`\nRun ${outcome.runId}: ${outcome.status}.`);
    for (const f of outcome.fresh) console.log(`  New: ${f.text}`);
    const waiting = review(db).length;
    console.log(waiting ? `${waiting} ${waiting === 1 ? 'difference is' : 'differences are'} waiting for a decision: npm run review` : 'Nothing is waiting for a decision.');
  }
  db.close();
  process.exit(outcome.status === 'failed' ? 2 : 0);
}
