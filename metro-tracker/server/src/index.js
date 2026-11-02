import { createServer } from 'node:http';
import { createApp } from './app.js';
import { config } from './config.js';
import { schedule } from './cron.js';
import { assertReady, openDb } from './db/index.js';
import { runScrape } from './scrapers/runner.js';

const db = openDb(config.dbPath);
try {
  assertReady(db);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const scrape = async (trigger) => {
  const outcome = await runScrape(db, { trigger });
  if (outcome.skipped) console.log(`[scrape:${trigger}] skipped: ${outcome.reason}`);
  else console.log(`[scrape:${trigger}] run ${outcome.runId} ${outcome.status}`);
  return outcome;
};

const server = createServer(createApp({ db, scrape, adminToken: config.adminToken }));
server.listen(config.port, config.host, () => {
  console.log(`Metro tracker API on http://${config.host === '0.0.0.0' ? 'localhost' : config.host}:${config.port}/api (database ${db.file})`);
  if (config.adminToken === 'change-me') console.log('ADMIN_TOKEN is still the default; set it in .env before exposing POST /api/refresh.');
});

let stopSchedule = () => {};
try {
  stopSchedule = schedule(config.scrapeCron, () => scrape('cron'), { onError: (err) => console.error('[scrape:cron]', err) });
  console.log(`Scheduled scrape: "${config.scrapeCron}" (server local time).`);
} catch (err) {
  console.error(`SCRAPE_CRON "${config.scrapeCron}" is not valid (${err.message}); scheduled scraping is off.`);
}
if (config.scrapeOnBoot) scrape('boot').catch((err) => console.error('[scrape:boot]', err));

const shutdown = () => {
  stopSchedule();
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 2000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
