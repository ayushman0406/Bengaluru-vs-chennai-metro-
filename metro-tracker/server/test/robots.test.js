import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createHttp } from '../src/lib/http.js';
import { parseRobots, productToken, robotsVerdict } from '../src/lib/robots.js';

// Excerpts of the live files, as read on 2 Nov 2026.
const WIKIPEDIA = `
User-agent: wget
Disallow: /

User-agent: *
Allow: /w/api.php?action=mobileview&
Allow: /w/load.php?
Disallow: /w/
Disallow: /api/
Disallow: /wiki/Special:
Disallow: /wiki/Wikipedia:Löschkandidaten/
`;
const GOOGLE_NEWS = `
User-agent: *
Disallow: /
Allow: /$
Allow: /topics/
Allow: /stories/
`;
const CMRL = 'User-agent: *\nDisallow:\n';

const token = productToken('metro-tracker/1.0 (independent civic research)');
const verdict = (text, path) => robotsVerdict(parseRobots(text), token, path).allowed;

describe('robots.txt', () => {
  it('keeps the scraper off the Wikipedia API and on article pages', () => {
    assert.equal(verdict(WIKIPEDIA, '/w/api.php?action=parse&page=Namma_Metro&prop=text&format=json'), false);
    assert.equal(verdict(WIKIPEDIA, '/w/api.php?action=mobileview&page=x'), true);
    assert.equal(verdict(WIKIPEDIA, '/wiki/Namma_Metro'), true);
    assert.equal(verdict(WIKIPEDIA, '/wiki/Special:Random'), false);
    assert.equal(verdict(WIKIPEDIA, '/wiki/Wikipedia:L%C3%B6schkandidaten/x'), false);
  });

  it('honours an Allow that ends with $ only for the exact path', () => {
    assert.equal(verdict(GOOGLE_NEWS, '/'), true);
    assert.equal(verdict(GOOGLE_NEWS, '/rss/search?q=Chennai%20Metro'), false);
    assert.equal(verdict(GOOGLE_NEWS, '/topics/abc'), true);
  });

  it('treats an empty Disallow as allowing everything', () => {
    assert.equal(verdict(CMRL, '/press-release/'), true);
  });

  it('uses a group naming the product token over the * group', () => {
    const groups = parseRobots('User-agent: *\nDisallow: /\n\nUser-agent: metro-tracker\nAllow: /\nCrawl-delay: 7\n');
    assert.deepEqual(robotsVerdict(groups, token, '/anything'), { allowed: true, rule: 'Allow: /', crawlDelay: 7 });
  });
});

describe('polite HTTP client', () => {
  const response = (status, body = '') => new Response(body, { status });

  it('does not fetch a page robots.txt disallows, and says why', async () => {
    const requested = [];
    const http = createHttp({
      userAgent: 'metro-tracker/1.0',
      minIntervalMs: 0,
      wait: async () => {},
      fetchImpl: async (url) => {
        requested.push(url);
        return url.endsWith('/robots.txt') ? response(200, GOOGLE_NEWS) : response(200, '<rss/>');
      },
    });
    const res = await http.get('https://news.google.com/rss/search?q=x');
    assert.equal(res.blocked, true);
    assert.match(res.reason, /robots\.txt disallows \/rss\/search/);
    assert.deepEqual(requested, ['https://news.google.com/robots.txt']);
  });

  it('treats a missing robots.txt as no restrictions and an unreachable one as off limits', async () => {
    const make = (robotsStatus) =>
      createHttp({ userAgent: 'metro-tracker/1.0', minIntervalMs: 0, wait: async () => {}, fetchImpl: async (url) => (url.endsWith('/robots.txt') ? response(robotsStatus) : response(200, 'ok')) });
    assert.equal((await make(404).get('https://www.bmrc.co.in/news/')).text, 'ok');
    assert.equal((await make(503).get('https://www.bmrc.co.in/news/')).blocked, true);
  });

  it('spaces requests to one host at least minIntervalMs apart', async () => {
    const waits = [];
    const http = createHttp({ userAgent: 'metro-tracker/1.0', minIntervalMs: 3000, wait: async (ms) => waits.push(ms), fetchImpl: async () => response(200, 'User-agent: *\nDisallow:\n') });
    await http.get('https://chennaimetrorail.org/a');
    await http.get('https://chennaimetrorail.org/b');
    assert.equal(waits.length, 2); // before the 2nd and 3rd request to the host (robots.txt was the 1st)
    assert.ok(waits.every((ms) => ms > 2900 && ms <= 3000));
  });
});
