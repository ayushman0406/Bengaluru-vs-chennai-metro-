-- Bengaluru vs Chennai metro tracker. Idempotent: `npm run migrate` can run any number of times.
--
-- Two kinds of data never mix:
--   1. The curated baseline (metros, phases, lines, line_baseline, station_events, meta), loaded by
--      `npm run seed` from src/seed/seed.json and costs.json. Scrapers never write to these tables.
--   2. Scrape history (scrape_runs, snapshots, line_metrics, sections, news_items). Every run appends; no
--      scraped value is ever written over a baseline figure.
--
-- A figure that is not known is NULL, never 0.

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL                      -- JSON
);

CREATE TABLE IF NOT EXISTS metros (
  code             TEXT PRIMARY KEY,        -- 'BLR' | 'MAA'
  name             TEXT NOT NULL,
  system           TEXT NOT NULL,
  agency           TEXT NOT NULL,
  opened           TEXT,                    -- 'YYYY-MM-DD', first passenger service
  color            TEXT,
  fill             TEXT,
  network_km       REAL,                    -- route km carrying passengers
  network_stations INTEGER,                 -- interchange stations counted once
  source_url       TEXT,
  source_note      TEXT,
  sort             INTEGER NOT NULL
);

-- Cost is sanctioned per phase, not per line, so it lives here and is never split across corridors.
CREATE TABLE IF NOT EXISTS phases (
  id              TEXT PRIMARY KEY,
  metro           TEXT NOT NULL REFERENCES metros(code),
  name            TEXT NOT NULL,
  km              REAL,
  sanctioned_cr   REAL,
  sanctioned_year INTEGER,
  revised_cr      REAL,                     -- NULL: no revised figure has been published
  revised_year    INTEGER,
  still_rising    INTEGER NOT NULL DEFAULT 0,
  known_gaps      TEXT NOT NULL DEFAULT '[]',  -- JSON array of fields no source confirmed
  source_url      TEXT,
  source_note     TEXT,
  sort            INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS lines (
  id              TEXT PRIMARY KEY,
  metro           TEXT NOT NULL REFERENCES metros(code),
  name            TEXT NOT NULL,
  terminals       TEXT,
  phase_label     TEXT,                     -- as written in the baseline, e.g. 'Phase 1 & 2'
  phase_ids       TEXT NOT NULL DEFAULT '[]',  -- JSON; empty when no phase has been sanctioned
  color           TEXT,
  wikipedia_match TEXT,                     -- JSON: which Wikipedia table rows describe this corridor
  sort            INTEGER NOT NULL
);

-- Curated, hand-verified figures per corridor. Dates are 'YYYY-MM'.
CREATE TABLE IF NOT EXISTS line_baseline (
  line_id          TEXT PRIMARY KEY REFERENCES lines(id),
  status           TEXT,
  planned_km       REAL,
  planned_stations INTEGER,
  original_date    TEXT,                    -- first announced deadline, never a later revision
  expected_date    TEXT,
  opened_date      TEXT,
  source_url       TEXT,
  source_note      TEXT
);

-- Section openings with an explicit length; they power the rolling windows.
CREATE TABLE IF NOT EXISTS station_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  metro       TEXT NOT NULL REFERENCES metros(code),
  line_id     TEXT REFERENCES lines(id),
  line_name   TEXT NOT NULL,
  name        TEXT NOT NULL,
  date        TEXT NOT NULL,                -- 'YYYY-MM-DD'
  stations    INTEGER,
  km          REAL,
  source_url  TEXT,
  source_note TEXT
);

CREATE TABLE IF NOT EXISTS scrape_runs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at  TEXT NOT NULL,
  finished_at TEXT,
  trigger     TEXT NOT NULL,                -- cron | catch-up | retry | api | cli
  pid         INTEGER,                      -- the process running it, to tell a pass in progress from one that died
  status      TEXT NOT NULL DEFAULT 'running',  -- running | ok | partial | failed | abandoned
  summary     TEXT                          -- JSON
);

-- One row per source per run: what was fetched (or why it was not) and what it yielded.
CREATE TABLE IF NOT EXISTS snapshots (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id         INTEGER NOT NULL REFERENCES scrape_runs(id),
  source_id      TEXT NOT NULL,
  metro          TEXT NOT NULL,
  url            TEXT NOT NULL,
  fetched_at     TEXT NOT NULL,
  http_status    INTEGER,
  status         TEXT NOT NULL,             -- ok | empty | blocked | error
  detail         TEXT,
  items          INTEGER,
  bytes          INTEGER,
  content_sha256 TEXT
);

-- Scraped figures in long format, so an unparsed figure is recorded as unavailable, with the raw
-- text kept for review, instead of being coerced to a number.
CREATE TABLE IF NOT EXISTS line_metrics (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  snapshot_id INTEGER NOT NULL REFERENCES snapshots(id),
  metro       TEXT NOT NULL,
  line_id     TEXT,                         -- NULL for network totals
  metric      TEXT NOT NULL,                -- wiki_length_km | wiki_stations | wiki_completes | wiki_network_km | wiki_network_stations
  value       REAL,                         -- NULL when unavailable, or when the metric is a date
  value_text  TEXT,                         -- a date: 'YYYY-MM-DD' | 'YYYY-MM' | 'YYYY', as precise as the source
  raw         TEXT,
  baseline    REAL,                         -- the curated figure it was checked against on that day
  diff_pct    REAL,
  confidence  TEXT NOT NULL,                -- high | low | unchecked | unavailable
  note        TEXT
);

-- Every section of line a source lists, with the date it opened or is due. New openings are found here.
CREATE TABLE IF NOT EXISTS sections (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  snapshot_id INTEGER NOT NULL REFERENCES snapshots(id),
  metro       TEXT NOT NULL,
  line_id     TEXT,                         -- NULL: a stretch the page does not track
  line        TEXT NOT NULL,                -- as the source names it
  name        TEXT NOT NULL,                -- 'terminal – terminal'
  km          REAL,
  stations    INTEGER,
  opens       TEXT,                         -- 'YYYY-MM-DD' | 'YYYY-MM' | 'YYYY'; NULL when the source gives no date
  raw         TEXT
);

CREATE TABLE IF NOT EXISTS news_items (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id      TEXT NOT NULL,
  metro          TEXT NOT NULL,
  title          TEXT NOT NULL,
  outlet         TEXT,
  url            TEXT NOT NULL,
  published      TEXT,                      -- 'YYYY-MM-DD'; NULL when the source gives no date
  signal         TEXT,                      -- 'delay' | 'deadline' | NULL
  first_seen_run INTEGER NOT NULL REFERENCES scrape_runs(id),
  last_seen_run  INTEGER NOT NULL REFERENCES scrape_runs(id),
  UNIQUE (source_id, url, title)
);

CREATE INDEX IF NOT EXISTS snapshots_by_source ON snapshots (source_id, id);
CREATE INDEX IF NOT EXISTS metrics_by_snapshot ON line_metrics (snapshot_id);
CREATE INDEX IF NOT EXISTS sections_by_snapshot ON sections (snapshot_id);
CREATE INDEX IF NOT EXISTS news_by_date ON news_items (metro, published);
