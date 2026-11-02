/* Every source the scraper reads, in the order it reads them. Requests run one at a time. */

const googleNews = (query) => `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
const wikiParse = (page) => `https://en.wikipedia.org/w/api.php?action=parse&page=${page}&prop=text&format=json`;
const wikiArticle = (page) => `https://en.wikipedia.org/wiki/${page}`;

const WIKI_ROLE = 'Structured line tables and network totals. Secondary source, cross-checked against the curated baseline.';

export const SOURCES = [
  {
    id: 'wikipedia_BLR',
    metro: 'BLR',
    kind: 'wikipedia',
    // The parse API is preferred; Wikipedia's robots.txt currently disallows /w/ for crawlers and
    // welcomes article pages, so the article is read whenever the API is off limits.
    urls: [wikiParse('Namma_Metro'), wikiArticle('Namma_Metro')],
    role: WIKI_ROLE,
  },
  {
    id: 'wikipedia_MAA',
    metro: 'MAA',
    kind: 'wikipedia',
    urls: [wikiParse('Chennai_Metro'), wikiArticle('Chennai_Metro')],
    role: WIKI_ROLE,
  },
  {
    id: 'cmrl_official',
    metro: 'MAA',
    kind: 'cmrl',
    urls: ['https://chennaimetrorail.org/press-release/'],
    role: 'CMRL press-release archive, parsed from a dated table.',
  },
  {
    id: 'bmrcl_official',
    metro: 'BLR',
    kind: 'bmrcl',
    urls: ['https://www.bmrc.co.in/news/'],
    role: 'BMRCL notices. Note: bmrcl.co.in does not resolve; www.bmrc.co.in is the live domain, and its news list is JavaScript-rendered so little of it parses.',
  },
  {
    id: 'news_rss_BLR',
    metro: 'BLR',
    kind: 'rss',
    urls: [googleNews('Namma Metro BMRCL Bengaluru metro delay OR deadline OR opening')],
    role: 'Google News RSS, Bengaluru. Headlines only — no figures are taken from news prose.',
  },
  {
    id: 'news_rss_MAA',
    metro: 'MAA',
    kind: 'rss',
    urls: [googleNews('Chennai Metro CMRL phase 2 delay OR deadline OR opening')],
    role: 'Google News RSS, Chennai. Headlines only — no figures are taken from news prose.',
  },
];
