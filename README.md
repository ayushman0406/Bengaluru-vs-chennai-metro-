# Bengaluru vs Chennai Metro — Head-to-Head Progress Tracker

A local-only, single-page site that pits **Namma Metro (BMRCL, Bengaluru)** against **Chennai Metro
(CMRL)** and scores them against the deadlines and budgets they were originally given.

**Current score: Bengaluru 3 – 3 Chennai** across six scored rounds. The split is the interesting part:
Bengaluru wins the rounds about *delivery and cost per kilometre*, Chennai wins every round about
*discipline* (delays, cost overruns). Neither city is actually winning — between them they are **~36 years late**
and **₹26,430 crore over budget** on just the phases where a revised cost has been published.

Every figure carries a source URL and a scrape timestamp. Nothing is estimated or invented: a value
that could not be confidently sourced is stored as `unavailable` and shown as **"Not yet announced"**,
never as `0` or a blank cell.

## The scoring

Six scored rounds, one point each, half each for a genuine tie. Each metric declares in the data
whether higher or lower wins, so the comparison direction is never something the UI guesses.

Network length and station count are **shown but not scored**: Namma Metro opened on 20 Oct 2011 and
Chennai Metro on 29 Jun 2015, so a bigger network today partly measures a head start of almost four
years rather than how well either city is building now (`scored: false` in `overview.js`).

| Round | Direction | Bengaluru | Chennai | Winner |
|---|---|---|---|---|
| Network in service | more | 96.1 km | 68.8 km | not scored |
| Stations in service | more | 83 | 52 | not scored |
| Opened in last 24 months | more | 22.3 km | 14.6 km | BLR |
| Sanctioned network delivered | more | 43.6% | 39.7% | BLR |
| Average delay per late corridor | less | 53 mo | 28 mo | MAA |
| Worst single delay | less | 75 mo | 38 mo | MAA |
| Cost per kilometre | less | ₹387 cr | ₹497 cr | BLR |
| Cost overrun | less | 67.2% | 30.1% | MAA |

Figures were re-checked by hand on **1 Nov 2026**. Since the 25 Aug 2026 snapshot: Chennai opened the
14.6 km Poonamallee Bypass–Vadapalani stretch (11 Oct 2026); Bengaluru's Blue Line is now reported for
March 2028 and the Pink Line's underground half for March 2027. Two calculations were also corrected:
Phase 3A (a budget-speech proposal) no longer counts as sanctioned, and the overrun percentage is now
taken over the phases that actually published a revised cost, not over every phase's budget.

The delivery round uses a 24-month window. Twelve months was zero for both cities, which reads as
missing data rather than as the indictment it is; a single 24-month round also avoids double-counting
the same opening across two rounds. Average delay is scored rather than total delay, because the
total would simply penalise whichever city happens to have more corridors. Cost per km is explicitly flagged on the site as *not*
like-for-like — underground corridors cost far more, and Chennai has proportionally more of them.

---

## Quick start

The live UI is the frontend at `metro-tracker/web`; the scraper and API are `metro-tracker/server`.
The curated figures live in `web/src/data/overview.js` (captured 25 Aug 2026, re-checked by hand
1 Nov 2026). The server builds its baseline from that file, and the page reads `GET /api/overview`
when the API is running, falling back to the same snapshot when it is not.

Requires **Node.js 22.5+**. The server uses the built-in `node:sqlite` module, so there is no native
build step; its npm scripts pass `--experimental-sqlite`, which Node 22.5–22.12 needs.

```bash
# 1. Backend
cd metro-tracker/server
npm install
cp .env.example .env   # optional: every setting has a default
npm run migrate        # create the SQLite schema (data/metro.db)
npm run seed           # build the curated baseline from overview.js and load it
npm run scrape         # one scrape pass (~15 s; requests are spaced 3 s apart per site)
npm start              # API on http://localhost:4000/api
npm test               # parsers, the 5% cross-check, robots.txt, and overview.js parity

# 2. Frontend (in a second terminal)
cd metro-tracker/web
npm install
npm run dev            # UI on http://localhost:5173
```

Vite proxies `/api` to port 4000, so open **http://localhost:5173**. Without the API the page shows
the snapshot; it switches to the API only once the API has completed a scrape.

---

## How the data is put together

The riskiest part of this project is that official metro sites are messy and change often, so the
data model separates two different things:

1. **Curated baseline** (`server/src/seed/seed.json` and `server/src/seed/costs.json`) — hand-verified
   original deadlines, planned lengths, station counts, section openings and sanctioned costs.
   `npm run seed` generates both files from `web/src/data/overview.js`, so the page and the server
   can never hold two sets of curated figures: **edit `overview.js`, then re-seed**; don't edit the
   JSON. Only inputs are copied, and every score, delay, rollup and cost per km is recomputed by the
   server (`npm test` checks the result against `overview.js`). `server/src/seed/overrides.js` holds
   what `overview.js` doesn't carry: which Wikipedia rows describe each corridor, and source URLs
   checked while building the server. Each entry has a `source_url` and a note explaining its basis.
   The phase costs name their sources (PIB, Business Standard) but have no URL yet, so
   `GET /api/sources` lists them under `missingSourceUrls`. **Scrapers never write the baseline.**
2. **Scraped snapshots** — every scrape run *appends* one snapshot per source (what was fetched, or
   why it was not), the figures read from it and any headlines. Nothing is overwritten, so the
   history is real recorded data.

Scraped values are then **cross-checked against the baseline**. A disagreement greater than 5% is
downgraded to `low` confidence and annotated `needs review`; a scraped value with no baseline figure
to compare against is `unchecked` and also needs review. Both show up beside the corridor
(`CORRIDORS[].scrape`) and in `GET /api/sources` rather than being silently trusted. A scrape never
changes a figure on the page: it tells a person which figures to re-check in `overview.js`.

Figures are computed **as of the day the baseline was curated** (`UPDATED_AT`), so the 24-month
window and the "checked" date on the page agree. `GET /api/overview?asOf=today` rolls the windows
forward to today instead.

**Delay** = current expected date (or the actual opening) measured against the *first* announced
target — never a later, quietly revised one. If either end is unknown, no delay is shown.

**Cost** is sanctioned per *phase*, not per line, so it is modelled at phase level. Splitting a phase
cost across its corridors would mean inventing an allocation. Overrun is only claimed where a revised
figure has actually been published; the other phases sit at their sanctioned cost and are excluded
from the overrun total, which means the real overrun is almost certainly larger than what is shown.
Costs are nominal rupees and are not inflation-adjusted.

### Cost data

| Phase | Sanctioned | Current | Overrun |
|---|---|---|---|
| BLR Phase 1 | ₹6,395 cr (2006) | ₹14,405 cr (final) | **+125%** |
| BLR Phase 2 | ₹26,405 cr (2014) | ₹40,425 cr (2025) | **+53%** |
| BLR Phase 2A & 2B | ₹14,788 cr (2021) | — | not published |
| BLR Phase 3 | ₹15,611 cr (2024) | — | not published |
| BLR Phase 3A | ₹15,000 cr (2022, budget-speech estimate) | — | not sanctioned; excluded from totals |
| MAA Phase 1 | ₹14,600 cr (2009) | ₹19,000 cr (2016 revision) | **+30%** |
| MAA Phase 1 Extension | ₹3,770 cr | — | published as final |
| MAA Phase 2 | ₹63,246 cr (2024) | — | not published |

> Note: English Wikipedia states Chennai Phase 2 cost "₹63.25 billion", which is a units error. The
> sanctioned figure is **₹63,246 crore** per the PIB release of 3 October 2024.

### Source notes (checked 2 Nov 2026)

The scraper reads robots.txt before every request and skips anything it disallows, spaces requests
to one site at least 3 s apart (longer if robots.txt sets a `Crawl-delay`), and sends a descriptive
user agent.

| Source | Status | Used for |
|---|---|---|
| `www.bmrc.co.in/news/` | ⚠️ live, nothing parses | BMRCL notices. **`bmrcl.co.in` does not resolve** — the live domain is `www.bmrc.co.in`, which has no robots.txt. The news list is filled in by JavaScript; the page as served reads "No Data Found", so the run records 0 items and says why. Only rows of the news table are read (the old scraper counted a footer link as a press release). |
| `chennaimetrorail.org/press-release/` | ✅ live | CMRL press releases, parsed from dated tables (1,327 items on 2 Nov 2026). Headlines only. |
| Wikipedia article pages | ✅ live | Line tables and network totals, a **secondary** source, cross-checked. Wikipedia's robots.txt disallows `/w/` for crawlers (which includes the `action=parse` API) and welcomes article pages, so the scraper tries the API URL, skips it, and reads `en.wikipedia.org/wiki/<page>`. |
| Google News RSS | ⛔ blocked by robots.txt | Google News disallows `/rss/search` for all user agents, so both feeds are recorded as `blocked` and never fetched. Headlines currently come from CMRL's archive alone. **No figures are ever extracted from news prose.** |

Wikipedia's line tables use colspan-heavy headers, rowspans and inconsistent column order, so each
table is expanded into a plain grid and its columns are found by header text. Each corridor has a
row matcher in `overrides.js` (table title, line, and optionally the section's terminals), and its
length and station count are summed over the matched section rows, counting each table cell once.
A row must yield **both** a distance and a station count to be trusted — that rule is what keeps
out the "proposed future extensions" tables, whose rows pair a distance with an estimated cost. A
matcher that stops matching after Wikipedia renames a line reports the figure as unavailable rather
than guessing. Network totals come from the infobox's operational figures.

---

## API

Base URL `http://localhost:4000/api`.

| Endpoint | Description |
|---|---|
| `GET /overview?months=36&asOf=` | **Everything the single-page site needs in one request**, in the same shape as the exports of `web/src/data/overview.js` (`CITIES`, `SCORE`, `ROUNDS`, `CORRIDORS`…), plus `TIMELINE` (over `months`) and `meta`. Used so the page renders one coherent snapshot instead of stitching endpoints that could disagree. `asOf` is `YYYY-MM-DD` or `today`; it defaults to the curation date. |
| `GET /health` | Liveness, last-updated timestamp, last scrape run. |
| `GET /metros` | Both metros with summary rollups (operational km/stations, total and worst delay, cost summary, 12-month window). |
| `GET /metros/:code/lines` | All corridors for one metro (`BLR` or `MAA`) with baseline, delay and scraped metrics. |
| `GET /phases` | Phase-level cost data with derived cost/km and overrun. |
| `GET /compare` | Both metros with their full line lists. |
| `GET /delays` | Original target vs actual/expected per corridor, sorted worst first. |
| `GET /timeline?months=12` | Monthly and cumulative km/stations opened, plus rolling-window totals. |
| `GET /news?metro=BLR&limit=20` | Matched headlines with their delay keywords. |
| `GET /sources` | Every source with last-scrape status, plus figures flagged for review and baseline gaps. |
| `POST /refresh` | Trigger a scrape. Requires header `x-admin-token: <ADMIN_TOKEN>`; at most once every 10 minutes, so the sources are never hammered. |

```bash
curl -X POST -H "x-admin-token: change-me" localhost:4000/api/refresh
```

---

## Configuration (`server/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port. |
| `HOST` | `127.0.0.1` | Interface the API listens on. |
| `DB_PATH` | `./data/metro.db` | SQLite file location, relative to `metro-tracker/server`. |
| `SCRAPE_CRON` | `15 3 * * *` | Cron expression for the scheduled scrape (server local time). |
| `SCRAPE_ON_BOOT` | `false` | Run a scrape immediately on server start. |
| `ADMIN_TOKEN` | `change-me` | Token required by `POST /api/refresh`. |
| `HTTP_TIMEOUT_MS` | `25000` | Outbound request timeout. |
| `HTTP_MIN_INTERVAL_MS` | `3000` | Minimum gap between two requests to the same site. |
| `HTTP_USER_AGENT` | descriptive UA | Sent with every scrape request. |

---

## The page

One continuous scrolling narrative with a sticky scroll-spy nav that keeps the live score visible,
plus a scroll-progress bar:

1. **Hero** — leads with the damage, charged against each city separately rather than as a combined
   total: Bengaluru is ₹22,030 cr over and 20.0 years late, Chennai ₹9,170 cr over and 13.8 years
   late, with a "worse" tag on whichever city loses each charge. The combined figure is demoted to a
   single line underneath. The two city cards sit side by side from `md` up, which deliberately frees
   the lower half of the screen for a large line-art metro drawn in perspective — so the cards can be
   dark enough to read comfortably while the train stays fully visible in clear space beneath them.
2. **Scorecard** — the nine rounds, each as a tug-of-war bar growing outward from a shared centre
   line, with the winning side at full opacity. Ends with a data-driven "how each city wins the next
   round" panel derived from whichever corridor is closest to flipping a result.
3. **Cost discipline** — sanctioned vs escalated cost per phase (grey bar = sanctioned, coloured
   overhang = escalation), cost per km ranked, and where the escalation actually sits.
4. **Keeping promises** — Gantt where each bar *starts* at the original deadline and *ends* at the
   actual or expected date, so the bar length is the delay. Amber = opened late, red = still
   overrunning. Below it, every corridor with its delay and the reason.
5. **Getting things open** — km and stations opened per month plus cumulative totals, switchable
   across 12 months / 3 years / 10 years.
6. **Corridors** — every corridor across all tracked fields, with per-cell source attribution and
   scraped cross-checks shown only when they disagree.
7. **Sources** — the rules the site follows, every source with last-scrape status, all figures
   flagged for review, and all baseline gaps.

The backdrop is a single large perspective metro (`MetroPerspective`), drawn as line art converging
on a vanishing point with converging rails and sleepers. Smaller trains were moved off the backdrop —
where they were barely visible — and onto the metrics themselves: `TrackRunner` traces a rail around
each city card and score card, and across each round of the scorecard, with a short animated dash
running the route.

Animations are hand-rolled (`IntersectionObserver` reveals, `requestAnimationFrame` counters, CSS
keyframes) rather than pulling in an animation library, and everything is disabled under
`prefers-reduced-motion`.

---

## Project layout

```
server/
  src/
    db/         schema.sql, migrate.js, index.js (node:sqlite wrapper)
    seed/       generate.js (overview.js → seed.json, costs.json), overrides.js, seed.js
    scrapers/   sources.js, wikipedia.js, official.js, news.js, runner.js
    lib/        http.js (robots.txt, pacing, retry), robots.js, parse.js (parsers, 5% cross-check),
                overview.js (scoring, pure), query.js (database → payloads)
    routes/     index.js
    app.js  cron.js  index.js
  test/         parse, robots and overview tests (node:test)
web/
  src/
    sections/   Hero (VS face-off), Duel (scorecard), Cost, Delays, Timeline, Corridors, Sources
    components/ ui.jsx (Reveal, Counter, GrowBar, Card...), Nav.jsx,
                MetroPerspective.jsx (hero backdrop), TrackRunner.jsx (rails on the metrics)
    lib/        api.js, format.js, hooks.js (useInView, useCountUp, useScrollSpy)
```

### Schema

`metros` · `phases` (cost) · `lines` · `line_baseline` (curated, immutable) · `scrape_runs` ·
`snapshots` (append-only) · `line_metrics` (long format with a `confidence` column) ·
`station_events` (powers rolling windows) · `news_items` · `meta` (curation date, round definitions).

Metrics are stored in long format specifically so that an unparsed figure can be recorded *as*
unavailable, with the raw text kept for review, instead of being coerced to a number.

---

## Notes and limitations

- Scope is **phase/corridor level**. Station-by-station granularity is a stretch goal.
- Some per-line figures genuinely are not published — for example Chennai's Phase 1 station split
  between the Blue and Green lines. Those are left unrecorded and listed under "Baseline gaps".
- Where a headline network total disagrees with the sum of its lines (Bengaluru: 83 vs 85), the app
  shows the network total and explains the difference rather than hiding it — interchange stations
  are counted once in the network figure.
- **Cost figures are nominal and not inflation-adjusted**, so part of every escalation reflects
  general price rises rather than mismanagement alone. Cost per km is also not like-for-like:
  underground corridors are far more expensive, which is most of why Chennai's Phase 1 (25 km of
  45.1 km underground) sits so much higher than Bengaluru's largely elevated Phase 1.
- Original deadlines for several corridors come from news reporting rather than DPR documents. They
  are cited, but they are secondary sources — `web/src/data/overview.js` is the one file to edit to
  improve this (then `npm run seed` in `metro-tracker/server`).
- Scrapers are polite: robots.txt honoured, a descriptive user agent, timeouts, sequential requests
  at least 3 s apart per site, one retry, daily by default.
- The 5% tolerance is per figure, so a short opening can slip under it (Bengaluru's 3.14 km Green
  Line extension was 3.3% of its network). The scraper flags disagreements; it does not detect every
  opening.
- This is an independent research project, not affiliated with BMRCL or CMRL, and uses no official
  logos or branding.
- Local-only by design — there is no remote git repository.
