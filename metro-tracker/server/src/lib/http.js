import { createHash } from 'node:crypto';
import { parseRobots, productToken, robotsVerdict } from './robots.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_CRAWL_DELAY_MS = 60_000;

/**
 * A polite HTTP client for the scrapers: a descriptive user agent, robots.txt checked before every
 * request, requests to one host spaced at least `minIntervalMs` apart (longer if robots.txt sets a
 * Crawl-delay), a timeout, and a single retry on network errors, 429 and 5xx.
 *
 * get() never throws for HTTP or network failures; it reports them in the result, so a scraper can
 * record exactly what happened.
 */
export function createHttp({ userAgent, timeoutMs = 25_000, minIntervalMs = 3_000, fetchImpl = globalThis.fetch, wait = sleep, log = () => {} }) {
  const token = productToken(userAgent);
  const robotsByOrigin = new Map();
  const lastRequestAt = new Map();
  const crawlDelayByHost = new Map();

  async function pace(host) {
    const gap = Math.max(minIntervalMs, crawlDelayByHost.get(host) ?? 0);
    const last = lastRequestAt.get(host);
    if (last !== undefined) {
      const due = last + gap - Date.now();
      if (due > 0) await wait(due);
    }
    lastRequestAt.set(host, Date.now());
  }

  async function fetchOnce(url, accept) {
    await pace(new URL(url).host);
    const res = await fetchImpl(url, {
      headers: { 'user-agent': userAgent, accept, 'accept-language': 'en-IN,en;q=0.8' },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const length = Number(res.headers.get('content-length'));
    if (length > MAX_BYTES) throw new Error(`response is ${length} bytes, over the ${MAX_BYTES}-byte limit`);
    const body = Buffer.from(await res.arrayBuffer());
    if (body.length > MAX_BYTES) throw new Error(`response is ${body.length} bytes, over the ${MAX_BYTES}-byte limit`);
    return { res, body };
  }

  async function fetchWithRetry(url, accept) {
    let lastError = null;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const { res, body } = await fetchOnce(url, accept);
        const retryable = res.status === 429 || res.status >= 500;
        if (!retryable || attempt === 2) return { res, body, attempts: attempt };
        const retryAfter = Number(res.headers.get('retry-after'));
        lastError = new Error(`HTTP ${res.status}`);
        await wait(Math.min(MAX_CRAWL_DELAY_MS, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : Math.max(5_000, minIntervalMs * 2)));
      } catch (err) {
        lastError = err;
        if (attempt === 2) break;
        log(`  retrying ${url} after: ${err.message}`);
        await wait(Math.max(5_000, minIntervalMs * 2));
      }
    }
    throw lastError;
  }

  /* RFC 9309: a 4xx robots.txt means no restrictions; a 5xx or unreachable one means stay out. */
  function robotsFor(origin) {
    if (!robotsByOrigin.has(origin)) {
      const url = `${origin}/robots.txt`;
      const pending = fetchWithRetry(url, 'text/plain, */*;q=0.5')
        .then(({ res, body }) => {
          if (res.ok) return { state: 'parsed', url, status: res.status, groups: parseRobots(body.toString('utf8')) };
          if (res.status >= 400 && res.status < 500) return { state: 'none', url, status: res.status, groups: [] };
          return { state: 'unreachable', url, status: res.status, error: `HTTP ${res.status}`, groups: [] };
        })
        .catch((err) => ({ state: 'unreachable', url, status: null, error: err.message, groups: [] }));
      robotsByOrigin.set(origin, pending);
    }
    return robotsByOrigin.get(origin);
  }

  /** Whether robots.txt lets us fetch `url`, with the reason in words. */
  async function permission(url) {
    const u = new URL(url);
    const robots = await robotsFor(u.origin);
    if (robots.state === 'unreachable') {
      return { allowed: false, unreachable: true, reason: `robots.txt could not be read (${robots.error}), so the site is treated as off limits` };
    }
    if (robots.state === 'none') return { allowed: true, reason: `no robots.txt (HTTP ${robots.status}), so no restrictions apply` };
    const verdict = robotsVerdict(robots.groups, token, u.pathname + u.search);
    if (verdict.crawlDelay !== null) crawlDelayByHost.set(u.host, Math.min(MAX_CRAWL_DELAY_MS, verdict.crawlDelay * 1000));
    if (verdict.allowed) return { allowed: true, reason: verdict.rule ? `robots.txt: ${verdict.rule}` : 'robots.txt has no rule for this path' };
    return { allowed: false, reason: `robots.txt disallows ${u.pathname} (${verdict.rule}), so it was not fetched` };
  }

  /**
   * Fetches `url` if robots.txt allows it.
   * Result: { url, fetchedAt, blocked, unreachable, reason, status, ok, text, bytes, sha256, error }.
   * `unreachable` means robots.txt itself could not be read, which is a failure to retry, not a rule.
   */
  async function get(url, { accept = 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5' } = {}) {
    const fetchedAt = new Date().toISOString();
    const verdict = await permission(url);
    if (!verdict.allowed) return { url, fetchedAt, blocked: true, unreachable: Boolean(verdict.unreachable), reason: verdict.reason, status: null, ok: false };
    try {
      const { res, body } = await fetchWithRetry(url, accept);
      return {
        url: res.url || url,
        fetchedAt,
        blocked: false,
        reason: verdict.reason,
        status: res.status,
        ok: res.ok,
        text: body.toString('utf8'),
        bytes: body.length,
        sha256: createHash('sha256').update(body).digest('hex'),
      };
    } catch (err) {
      return { url, fetchedAt, blocked: false, reason: verdict.reason, status: null, ok: false, error: err.name === 'TimeoutError' ? `timed out after ${timeoutMs} ms` : err.message };
    }
  }

  return { get, permission, userAgent };
}
