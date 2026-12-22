import { readFileSync } from 'node:fs';
import { openDb } from '../src/db/index.js';
import { migrate } from '../src/db/migrate.js';
import { createHttp } from '../src/lib/http.js';
import { seedFrom } from '../src/seed/generate.js';
import { loadSeed } from '../src/seed/seed.js';

export const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

/* The curated figures as they stood on 1 November 2026, whatever overview.js says today, so a test
   about a difference does not stop testing it once that difference has been accepted. */
export const NOVEMBER = fixture('overview-2026-11-01.js');
const generated = await seedFrom(NOVEMBER);
export const november = () => structuredClone({ seed: generated.seed, costs: generated.costs });

export function seededDb(files = november()) {
  const db = openDb(':memory:');
  migrate(db);
  loadSeed(db, files);
  return db;
}

const ROBOTS = 'User-agent: *\nDisallow: /w/\nDisallow: /rss/\n';

/* The sources as one fake web: the two articles from fixtures, an empty page for everything else.
   `down` lists hosts that cannot be reached. */
export function fakeWeb({ blr = fixture('wiki-dates.html'), maa = fixture('wiki-lines.html'), down = [] } = {}) {
  const requested = [];
  const http = createHttp({
    userAgent: 'metro-tracker/1.0',
    minIntervalMs: 0,
    wait: async () => {},
    fetchImpl: async (url) => {
      const { host, pathname } = new URL(url);
      if (down.includes('*') || down.includes(host)) throw new TypeError('fetch failed');
      requested.push(url);
      if (pathname === '/robots.txt') return new Response(ROBOTS);
      if (pathname === '/wiki/Namma_Metro') return new Response(blr);
      if (pathname === '/wiki/Chennai_Metro') return new Response(maa);
      return new Response('<html><body></body></html>');
    },
  });
  return { http, requested };
}
