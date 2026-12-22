# Bengaluru vs Chennai Metro — Head-to-Head Progress Tracker

A local-only, single-page site that pits **Namma Metro (BMRCL, Bengaluru)** against **Chennai Metro
(CMRL)** and scores them against the deadlines and budgets they were originally given.

**Current score: Bengaluru 3 – 3 Chennai** across six scored rounds. The split is the interesting part:
Bengaluru wins the rounds about *delivery and cost per kilometre*, Chennai wins every round about
*discipline* (delays, cost overruns). Neither city is actually winning — between them they are **~36 years late**
and **₹26,430 crore over budget** on just the phases where a revised cost has been published.

Every figure names its source, and the page says when it was last checked. Nothing is estimated or
invented: a value that could not be confidently sourced is stored as `unavailable` and shown as
**"Not yet announced"**, never as `0` or a blank cell.

## The scoring

Six scored rounds, one point each, half each for a genuine tie. Each metric declares in the data
whether higher or lower wins, so the comparison direction is never something the UI guesses.

Network length and station count are **shown but not scored**: Namma Metro opened on 20 Oct 2011 and
Chennai Metro on 29 Jun 2015, so a bigger network today partly measures a head start of almost four
years rather than how well either city is building now (`scored: false` in `overview.js`).

| Round | Direction | Bengaluru | Chennai | Winner |
|---|---|---|---|---|
| Network in service | more | 103.6 km | 68.8 km | not scored |
| Stations in service | more | 88 | 52 | not scored |
| Opened in last 24 months | more | 26.7 km | 14.6 km | BLR |
| Sanctioned network delivered | more | 47.0% | 39.7% | BLR |
| Average delay per late corridor | less | 53 mo | 28 mo | MAA |
| Worst single delay | less | 78 mo | 38 mo | MAA |
| Cost per kilometre | less | ₹387 cr | ₹497 cr | BLR |
| Cost overrun | less | 67.2% | 30.1% | MAA |

Figures were re-checked by hand on **1 Nov 2026**. Since the 25 Aug 2026 snapshot: Chennai opened the
14.6 km Poonamallee Bypass–Vadapalani stretch (11 Oct 2026); Bengaluru's Blue Line was reported for
March 2028 and the Pink Line's underground half for March 2027. Two calculations were also corrected:
Phase 3A (a budget-speech proposal) no longer counts as sanctioned, and the overrun percentage is now
taken over the phases that actually published a revised cost, not over every phase's budget.

The sources were read again on **22 Dec 2026**, and one opening was added: the elevated half of Bengaluru's
Pink Line, Kalena Agrahara–Suddagunte Palya (7.5 km, six stations, 14 Nov 2026). The 24-month window moved
to that date too, so the Green Line's November 2024 extension (3.1 km) no longer counts in it. The line's
underground half moved from March 2027 to June 2027, which is how this page reads the "mid-2027" that
BMRCL's managing director gave in December 2026.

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
npm start              # API on http://localhost:4000/api
npm test               # reading the sources, the schedule, the review, and overview.js parity

# 2. Frontend (in a second terminal)
cd metro-tracker/web
npm install
npm run dev            # UI on http://localhost:5173
npm test               # the wording, the gap rule, live figures, camera framing and scroll tracks
```

`npm start` needs no setup. It creates the database, loads the figures from `overview.js` and reads
the sources, which takes about 20 seconds because requests to one site are spaced 3 s apart. To
change a setting, copy `.env.example` to `.env`.

Vite proxies `/api` to port 4000, so open **http://localhost:5173**. Without the API the page shows
the snapshot; it switches to the API only once the API has read its sources.

---

## Keeping the figures fresh

While the server is running it reads every source once a day, at 03:15. A laptop that was asleep or
switched off at that time reads them when it comes back, and a source that could not be reached is
tried again after 15 minutes, then 30, and so on up to every 6 hours. `npm run scrape` reads them all
right away.

Each reading is compared with the page: new openings, line lengths, station counts, and the date each
line opened or is due. **A reading never changes a figure.** Whatever differs waits for a person, and
`npm run review` (in `metro-tracker/server`) is where they decide:

```bash
# What is waiting
npm run review
# Take the source's figure
npm run review -- accept blr-pink.due
# Take the one you found instead, and say where
npm run review -- accept blr-pink.due=2027-05 --source https://…
# Leave the page as it is
npm run review -- keep blr-pink.due --why "Wikipedia gives no source for its date"
```

The names come from the list. Look for a second source before accepting anything: most differences
come from Wikipedia, which anyone can edit.

Accepting a figure writes it into `overview.js`, works out everything that follows from it (delays,
shares, costs per km, the score) and dates the page to the day the sources were read. Keeping the
page's figure records your reason in `server/src/seed/kept.json`, and the same reading is not raised
again until the source changes. Either way the result is a change to files in this repository, so
commit it.

The API serves the new figures at once. A page that is already open asks for them every ten minutes,
and when you come back to its tab, then offers **Show new figures** in its top bar and brings you back
to where you were reading. Whatever is still waiting is listed under "How the score is kept".

The sources are not read for costs or first deadlines. To change one of those, edit `overview.js` and
run `npm run seed`, which works out the figures that follow from it.

---

## How the data is put together

The riskiest part of this project is that official metro sites are messy and change often, so the
data model separates two different things:

1. **Curated baseline** (`server/src/seed/seed.json` and `server/src/seed/costs.json`) — hand-verified
   original deadlines, planned lengths, station counts, section openings and sanctioned costs.
   Both files are generated from `web/src/data/overview.js`, by `npm run seed` and by every decision
   in `npm run review`, so the page and the server can never hold two sets of curated figures. Don't
   edit the JSON. Only inputs are copied, and every score, delay, rollup and cost per km is
   recomputed by the server (`npm test` checks the result against `overview.js`).
   `server/src/seed/overrides.js` holds what `overview.js` doesn't carry: which Wikipedia rows
   describe each corridor, and source URLs checked while building the server. Each entry has a
   `source_url` and a note explaining its basis. The phase costs name their sources (PIB, Business
   Standard) but have no URL yet, so `GET /api/sources` lists them under `missingSourceUrls`.
   **Scrapers never write the baseline.**
2. **Scraped snapshots** — every scrape run *appends* one snapshot per source (what was fetched, or
   why it was not), the figures and dated stretches of line read from it, and any headlines. Nothing
   is overwritten, so the history is real recorded data.

Scraped values are then **cross-checked against the baseline**. A length or station count more than 5%
away, or a date that disagrees as far as the source states it, is downgraded to `low` confidence and
annotated `needs review`; a scraped value with no baseline figure to compare against is `unchecked`
and also needs review. New openings are found separately, from each stretch's own opening date,
because a short one slips under the 5% (Bengaluru's 3.14 km Green Line extension was 3.3% of its
network). Every difference shows beside its corridor (`CORRIDORS[].scrape`), in `GET /api/review` and
on the page, rather than being silently trusted.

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

### Source notes (checked 22 Dec 2026)

The scraper reads robots.txt before every request and skips anything it disallows, spaces requests
to one site at least 3 s apart (longer if robots.txt sets a `Crawl-delay`), and sends a descriptive
user agent.

| Source | Status | Used for |
|---|---|---|
| `www.bmrc.co.in/news/` | ⚠️ live, nothing parses | BMRCL notices. The live domain is **`www.bmrc.co.in`, not `bmrcl.co.in`**, and it has no robots.txt. The news list is filled in by JavaScript; the page as served reads "No Data Found", so the run records 0 items and says why. Only rows of the news table are read (the old scraper counted a footer link as a press release). |
| `chennaimetrorail.org/press-release/` | ✅ live | CMRL press releases, parsed from dated tables (1,347 items on 22 Dec 2026). Headlines only. |
| Wikipedia article pages | ✅ live | Line tables, with the date each stretch opened or is due, and network totals: a **secondary** source, cross-checked. Wikipedia's robots.txt disallows `/w/` for crawlers (which includes the `action=parse` API) and welcomes article pages, so the scraper tries the API URL, skips it, and reads `en.wikipedia.org/wiki/<page>`. |
| Google News RSS | ⛔ blocked by robots.txt | Google News disallows `/rss/search` for all user agents, so both feeds are recorded as `blocked` and never fetched. Headlines currently come from CMRL's archive alone. **No figures are ever extracted from news prose.** |

Wikipedia's line tables use colspan-heavy headers, rowspans and inconsistent column order, so each
table is expanded into a plain grid and its columns are found by header text. Each corridor has a
row matcher in `overrides.js` (table title, line, and optionally the section's terminals), and its
length and station count are summed over the matched section rows, counting each table cell once.
A row must yield **both** a distance and a station count to be trusted — that rule is what keeps
out the "proposed future extensions" tables, whose rows pair a distance with an estimated cost. A
matcher that stops matching after Wikipedia renames a line reports the figure as unavailable rather
than guessing. A corridor is complete on the date of its last section, so it has no date while any of
its sections has none. Network totals come from the infobox's operational figures.

---

## API

Base URL `http://localhost:4000/api`.

| Endpoint | Description |
|---|---|
| `GET /overview?months=36&asOf=` | **Everything the single-page site needs in one request**, in the same shape as the exports of `web/src/data/overview.js` (`CITIES`, `SCORE`, `ROUNDS`, `CORRIDORS`…), plus `TIMELINE` (over `months`), `REVIEW` (the differences waiting for a decision), `READING` (how the last reading went, in a sentence) and `meta`. Used so the page renders one coherent snapshot instead of stitching endpoints that could disagree. `asOf` is `YYYY-MM-DD` or `today`; it defaults to the curation date. |
| `GET /health` | Liveness, last-updated timestamp, last scrape run, and how many differences are waiting. |
| `GET /metros` | Both metros with summary rollups (operational km/stations, total and worst delay, cost summary, 12-month window). |
| `GET /metros/:code/lines` | All corridors for one metro (`BLR` or `MAA`) with baseline, delay and scraped metrics. |
| `GET /phases` | Phase-level cost data with derived cost/km and overrun. |
| `GET /compare` | Both metros with their full line lists. |
| `GET /delays` | Original target vs actual/expected per corridor, sorted worst first. |
| `GET /timeline?months=12` | Monthly and cumulative km/stations opened, plus rolling-window totals. |
| `GET /news?metro=BLR&limit=20` | Matched headlines with their delay keywords. |
| `GET /sources` | Every source with last-scrape status, plus figures flagged for review and baseline gaps. |
| `GET /review` | What the sources say that the page does not: the differences waiting for a decision, with what accepting each would change, and the ones kept, with their reasons. |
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
| `SCRAPE_CRON` | `15 3 * * *` | When the sources are read: a cron expression in the server's local time. `off` stops it; `npm run scrape` still works. |
| `ADMIN_TOKEN` | `change-me` | Token required by `POST /api/refresh`. |
| `HTTP_TIMEOUT_MS` | `25000` | Outbound request timeout. |
| `HTTP_MIN_INTERVAL_MS` | `3000` | Minimum gap between two requests to the same site. |
| `HTTP_USER_AGENT` | descriptive UA | Sent with every scrape request. |

---

## The page

The page is a race. Bengaluru's train is blue and runs on the left track; Chennai's is orange and
runs on the right. **The gap between their noses is the gap between the two figures on screen**: if
Chennai's figure is a third smaller, Bengaluru's train is a third of a train ahead. Rounds that are
shown but not scored run level.

1. **Scoreboard**: the two names, the score, and the trains between them, level at 3–3.
2. **Rounds**: eight questions, one per screen. Both numbers rise at once, the leader pulls ahead, and
   the running score follows. Each round is set somewhere along the line that fits its question: a
   station for the station count, an unfinished span for the share delivered, tunnel mouths for the
   cost per kilometre, signals for the delays.
3. **Rounds that can still flip**: how close each result is, and what would change it.
4. **If every date holds**: pick a date and the trains move to the kilometres each city would then have
   open, using only the dates each has published.
5. **First promised, and when it lands**: every corridor against its first deadline.
6. **From promise to platform**: how many kilometres are proposed, sanctioned, under construction and
   open.
7. **How the score is kept**: the rules, what every phase cost, the sources, what is still missing, and
   what the sources now say that nobody has checked yet.

The trains and the line are built in code (`web/src/three`) and drawn with three.js. They are generic
models that carry no operator's logo or livery. The scene depends on the scroll position alone, so
scrolling back or following a link always lands on the same picture. With reduced motion switched on,
or on a phone held sideways, each section shows its own still picture instead. Without WebGL the
trains are left out and every figure is still there.

Design rules for anyone changing the page are in `.grok/skills/metro-editorial-ui/SKILL.md`.

---

## Project layout

```
server/
  src/
    db/         schema.sql, migrate.js, index.js (node:sqlite wrapper)
    seed/       generate.js (overview.js → seed.json, costs.json), overrides.js, seed.js,
                accept.js, literals.js (a decision → overview.js), kept.json
    scrapers/   sources.js, wikipedia.js, official.js, news.js, runner.js
    lib/        http.js (robots.txt, pacing, retry), robots.js, dates.js,
                parse.js (parsers, 5% cross-check), readings.js (what each reading is checked against),
                review.js (what is waiting for a decision), overview.js (scoring, pure),
                query.js (database → payloads)
    routes/     index.js
    index.js    the server; app.js answers requests
    cron.js  refresh.js   which sources are due, and when to try again
    ready.js    creates or upgrades the database, and takes in changes to overview.js
    review.js   npm run review
  test/         node:test, one file per subject
web/
  src/
    data/       overview.js (the curated figures), live.js (the API's instead, when it is running),
                race.js (every number and sentence on the page, derived from them)
    sections/   Hero, Intro, Ride (the rounds), Flips, Timetables, Deadlines, Pipeline, Method, Footer
    components/ Nav, Versus, MetroStage (loads the 3D scene), RiseText, ShareButton, ModelCredit
    three/      trainShell, livery, materials, buildTrain, buildLine (the models),
                choreography, frame, tracks (what the scroll does with them), MetroScene
    lib/        lead.js (the gap rule), format.js, motion.js, smoothScroll.js, useEntrance.js,
                watch.js, useNewFigures.js (new figures while the page is open),
                place.js, keepPlace.js (the reader's place, when the page changes shape)
  scripts/      stills.sh (renders the still picture in the last section)
  test/         node:test: the wording, the gap rule, live figures, the reader's place,
                camera framing and scroll tracks
```

### Schema

`metros` · `phases` (cost) · `lines` · `line_baseline` (curated, immutable) · `scrape_runs` ·
`snapshots` (append-only) · `line_metrics` (long format with a `confidence` column) ·
`sections` (every stretch a source lists, and when it opened or is due) ·
`station_events` (powers rolling windows) · `news_items` · `meta` (curation date, round definitions).

Metrics are stored in long format specifically so that an unparsed figure can be recorded *as*
unavailable, with the raw text kept for review, instead of being coerced to a number.

---

## Notes and limitations

- Scope is **phase/corridor level**. Station-by-station granularity is a stretch goal.
- Some per-line figures genuinely are not published — for example Chennai's Phase 1 station split
  between the Blue and Green lines. Those are left unrecorded and listed under "Baseline gaps".
- Where a headline network total disagrees with the sum of its lines (Bengaluru: 88 vs 91), the app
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
- New openings are read from Wikipedia's line tables, so a stretch it does not list, or has not dated
  to the day, is not raised.
- This is an independent research project, not affiliated with BMRCL or CMRL, and uses no official
  logos or branding.
- Local-only by design: it runs on your own machine.
