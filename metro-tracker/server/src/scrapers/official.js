import * as cheerio from 'cheerio';
import { cleanText, newsSignal, parseDayFirstDate } from '../lib/parse.js';

/* The operators' own announcement pages. They are read for dated headlines only: no figure is
   taken from a press-release title. */

const absolute = (href, base) => {
  try {
    return href ? new URL(href, base).href : null;
  } catch {
    return null;
  }
};

/** CMRL's press-release archive: TablePress tables of Date | Release | PDF link, newest first. */
export function parseCmrlPressReleases(html, pageUrl) {
  const $ = cheerio.load(html);
  const items = [];
  const seen = new Set();
  $('table').each((_, table) => {
    $(table)
      .find('tr')
      .each((__, tr) => {
        const cells = $(tr).children('td');
        if (cells.length < 2) return;
        const published = parseDayFirstDate($(cells[0]).text());
        const title = cleanText($(cells[1]).text());
        if (!published || !title) return;
        const url = absolute($(tr).find('a[href]').first().attr('href'), pageUrl) ?? pageUrl;
        const key = `${url}|${title}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push({ metro: 'MAA', title, outlet: 'CMRL (official)', url, published, signal: newsSignal(title) });
      });
  });
  return { items, note: null };
}

/**
 * BMRCL's news page is a Next.js app that fills its table in the browser, so the HTML it serves
 * usually holds an empty table reading "No Data Found". Only rows of that table are read (never
 * links elsewhere on the page), and an empty result says why instead of looking like "no news".
 */
export function parseBmrclNews(html, pageUrl) {
  const $ = cheerio.load(html);
  const items = [];
  $('table tr').each((_, tr) => {
    const cells = $(tr).children('td');
    if (cells.length < 2) return;
    const texts = cells.map((__, td) => cleanText($(td).text())).get();
    const title = texts.slice(1).find((t) => t && !/^no data found$/i.test(t) && !/^\d+$/.test(t) && !/^(?:view|download|click here)$/i.test(t));
    if (!title) return;
    const published = texts.map(parseDayFirstDate).find(Boolean) ?? null;
    const url = absolute($(tr).find('a[href]').first().attr('href'), pageUrl) ?? pageUrl;
    items.push({ metro: 'BLR', title, outlet: 'BMRCL (official)', url, published, signal: newsSignal(title) });
  });
  const jsRendered = /__NEXT_DATA__|id="__next"/.test(html);
  const emptyTable = /no data found/i.test(html);
  let note = null;
  if (!items.length && jsRendered) {
    note = `the news list is rendered by JavaScript in the browser${emptyTable ? ' and the page as served reads "No Data Found"' : ''}, so nothing could be parsed`;
  }
  return { items, note };
}
