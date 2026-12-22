import * as cheerio from 'cheerio';
import { cleanText, newsSignal, parseRssDate } from '../lib/parse.js';

/* News RSS, read for headlines only. Headlines feed the "latest news" list and its delay
   keywords; no figure is ever taken from news prose. */

/** Google News titles end in " - Outlet"; the outlet is split off when the feed also names it. */
function splitOutlet(title, source) {
  if (source && title.endsWith(` - ${source}`)) return { title: title.slice(0, -(source.length + 3)), outlet: source };
  const m = title.match(/^(.*\S)\s+-\s+([^-]{2,60})$/);
  return m ? { title: m[1], outlet: source || m[2] } : { title, outlet: source || null };
}

export function parseRss(xml, metro) {
  const $ = cheerio.load(xml, { xml: true });
  const items = [];
  $('item').each((_, item) => {
    const el = $(item);
    const rawTitle = cleanText(el.children('title').text());
    const url = cleanText(el.children('link').text());
    if (!rawTitle || !url) return;
    const { title, outlet } = splitOutlet(rawTitle, cleanText(el.children('source').text()) || null);
    items.push({ metro, title, outlet, url, published: parseRssDate(el.children('pubDate').text()), signal: newsSignal(title) });
  });
  return { items, note: null };
}
