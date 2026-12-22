import { timingSafeEqual } from 'node:crypto';
import * as q from '../lib/query.js';

/* Every endpoint under /api. Handlers return a payload (sent as JSON) or throw an error with a
   `status`. */

const int = (value, fallback, { min, max }) => {
  if (value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw Object.assign(new Error(`expected an integer between ${min} and ${max}, got "${value}"`), { status: 400 });
  return n;
};

const metroParam = (value) => {
  if (value === null) return null;
  const code = value.toUpperCase();
  if (code !== 'BLR' && code !== 'MAA') throw Object.assign(new Error('metro must be BLR or MAA'), { status: 400 });
  return code;
};

const sameToken = (given, expected) => {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(String(expected));
  return a.length === b.length && timingSafeEqual(a, b);
};

const MIN_REFRESH_GAP_MS = 10 * 60 * 1000;

export function routes({ db, scrape, adminToken }) {
  let lastRefreshAt = 0;
  return [
    ['GET', '/api/overview', ({ query }) => q.overview(db, { asOf: query.get('asOf'), months: int(query.get('months'), 36, { min: 1, max: 240 }) })],
    ['GET', '/api/health', () => q.health(db)],
    ['GET', '/api/metros', ({ query }) => q.metros(db, { asOf: query.get('asOf') })],
    [
      'GET',
      /^\/api\/metros\/([A-Za-z]{3})\/lines$/,
      ({ match }) => {
        const payload = q.lines(db, match[1].toUpperCase());
        if (!payload) throw Object.assign(new Error('metro must be BLR or MAA'), { status: 404 });
        return payload;
      },
    ],
    ['GET', '/api/phases', () => q.phases(db)],
    ['GET', '/api/compare', ({ query }) => q.compare(db, { asOf: query.get('asOf') })],
    ['GET', '/api/delays', () => q.delays(db)],
    ['GET', '/api/timeline', ({ query }) => q.timelinePayload(db, { months: int(query.get('months'), 12, { min: 1, max: 240 }), asOf: query.get('asOf') })],
    ['GET', '/api/news', ({ query }) => q.news(db, { metro: metroParam(query.get('metro')), limit: int(query.get('limit'), 20, { min: 1, max: 200 }) })],
    ['GET', '/api/sources', () => q.sources(db)],
    ['GET', '/api/review', () => q.reviewPayload(db)],
    [
      'POST',
      '/api/refresh',
      async ({ headers }) => {
        if (!sameToken(headers['x-admin-token'], adminToken)) throw Object.assign(new Error('x-admin-token is missing or wrong'), { status: 401 });
        // The sources are other people's servers: a manual refresh cannot be used to hammer them.
        const wait = lastRefreshAt + MIN_REFRESH_GAP_MS - Date.now();
        if (wait > 0) throw Object.assign(new Error(`a refresh ran less than 10 minutes ago; try again in ${Math.ceil(wait / 60000)} min`), { status: 429 });
        lastRefreshAt = Date.now();
        const outcome = await scrape({ trigger: 'api' });
        return outcome.skipped ? { ok: false, skipped: true, reason: outcome.reason } : { ok: outcome.status !== 'failed', runId: outcome.runId, status: outcome.status, sources: outcome.results.map(({ id, status, detail }) => ({ id, status, detail })) };
      },
    ],
  ];
}
