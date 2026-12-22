import { createServer } from 'node:http';
import { createApp } from './app.js';
import { config } from './config.js';
import { parseCron } from './cron.js';
import { openDb } from './db/index.js';
import { review } from './lib/query.js';
import { bringUpToDate } from './ready.js';
import { createRefresher } from './refresh.js';
import { runScrape } from './scrapers/runner.js';

const db = openDb(config.dbPath);
try {
  await bringUpToDate(db);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

// The same thing every minute (a file with a mistake in it, a pass in another terminal) is said once.
let said = null;
const say = (line) => {
  if (line !== said) console.log(line);
  said = line;
};

async function scrape(due) {
  const outcome = await runScrape(db, due);
  if (outcome.skipped) {
    say(`[${due.trigger}] skipped: ${outcome.reason}`);
    return outcome;
  }
  say(`[${due.trigger}] run ${outcome.runId} ${outcome.status}: ${outcome.results.map((r) => `${r.id} ${r.status}`).join(', ')}`);
  for (const f of outcome.fresh) say(`  New: ${f.text}`);
  if (outcome.fresh.length) say(`  ${review(db).length} waiting for a decision: npm run review`);
  return outcome;
}

const server = createServer(createApp({ db, scrape, adminToken: config.adminToken }));
server.listen(config.port, config.host, () => {
  console.log(`Metro tracker API on http://${config.host === '0.0.0.0' ? 'localhost' : config.host}:${config.port}/api (database ${db.file})`);
  if (config.adminToken === 'change-me') console.log('ADMIN_TOKEN is still the default; set it in .env before exposing POST /api/refresh.');
});

let refresher = null;
if (config.scrapeCron === 'off') {
  console.log('SCRAPE_CRON is off: the sources are only read by `npm run scrape`.');
} else {
  try {
    refresher = createRefresher({ db, schedule: parseCron(config.scrapeCron), scrape });
    console.log(`Reading the sources at "${config.scrapeCron}" (server local time), or as soon after as this server is running.`);
  } catch (err) {
    console.error(`SCRAPE_CRON "${config.scrapeCron}" is not valid (${err.message}); the sources are not read on a schedule.`);
  }
}

/* Once a minute: take in an edit to overview.js, then read any source that is due. */
async function beat() {
  try {
    const { loaded, problem } = await bringUpToDate(db);
    if (loaded) say('Took in the changes to overview.js.');
    if (problem) say(problem);
    await refresher?.check();
  } catch (err) {
    console.error('Could not refresh:', err);
  }
}
beat();
const heartbeat = setInterval(beat, 60_000);

const shutdown = () => {
  clearInterval(heartbeat);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 2000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
