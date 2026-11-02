import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The server package root, so paths in .env resolve the same from any working directory. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const envFile = path.join(ROOT, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = (key, fallback) => {
  const value = process.env[key];
  return value === undefined || value.trim() === '' ? fallback : value.trim();
};

export const config = {
  port: Number(env('PORT', '4000')),
  host: env('HOST', '127.0.0.1'),
  dbPath: path.resolve(ROOT, env('DB_PATH', './data/metro.db')),
  scrapeCron: env('SCRAPE_CRON', '15 3 * * *'),
  scrapeOnBoot: env('SCRAPE_ON_BOOT', 'false') === 'true',
  adminToken: env('ADMIN_TOKEN', 'change-me'),
  httpTimeoutMs: Number(env('HTTP_TIMEOUT_MS', '25000')),
  httpMinIntervalMs: Number(env('HTTP_MIN_INTERVAL_MS', '3000')),
  httpUserAgent: env(
    'HTTP_USER_AGENT',
    'metro-tracker/1.0 (independent civic research comparing Bengaluru and Chennai metro progress; one request per page per day)',
  ),
};

/** The overview.js snapshot the baseline is generated from, when the web app sits beside the server. */
export const OVERVIEW_PATH = path.resolve(ROOT, '../web/src/data/overview.js');
export const SEED_DIR = path.join(ROOT, 'src/seed');
