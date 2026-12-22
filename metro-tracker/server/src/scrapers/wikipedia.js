import * as cheerio from 'cheerio';
import { cleanText, parseCount, parseKm, parseWhen } from '../lib/parse.js';

/* Wikipedia is a secondary source: it is read for line tables and network totals, and every figure
   is cross-checked against the curated baseline rather than trusted.

   Its line tables have colspan-heavy headers, rowspans and an inconsistent column order, so each
   table is first expanded into a plain grid, and columns are found by their header text. A row is
   trusted only if it yields BOTH a distance and a station count; that one rule keeps out tables
   such as proposed extensions, whose rows pair a distance with an estimated cost. */

const UNTRUSTED_ROW = 'no wikitable row gave both a distance and a station count';

const NOT_TEXT = 'sup.reference, .reference, .mw-ref, style, script, .sortkey, .noprint, [style*="display:none"], [style*="display: none"]';

const words = (text) =>
  cleanText(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** "Purple", "Purple Line", "Purple line (Line 1)" → "purple". */
export const lineKey = (text) => words(String(text).replace(/\(.*?\)/g, '')).replace(/\bline\b/g, '').replace(/\s+/g, ' ').trim();

const cellText = ($, el) => {
  const copy = $(el).clone();
  copy.find(NOT_TEXT).remove();
  copy.find('br').replaceWith(' ');
  return cleanText(copy.text());
};

/** Expands rowspan and colspan so grid[r][c] is the cell covering that position. */
function tableGrid($, table) {
  const grid = [];
  let nextId = 0;
  $(table)
    .find('tr')
    .filter((_, tr) => $(tr).closest('table').is(table))
    .each((r, tr) => {
      grid[r] ??= [];
      let c = 0;
      $(tr)
        .children('th, td')
        .each((_, el) => {
          while (grid[r][c]) c += 1;
          const cell = { id: nextId++, text: cellText($, el), header: el.tagName === 'th', origin: r };
          const rowspan = Math.max(1, Number($(el).attr('rowspan')) || 1);
          const colspan = Math.max(1, Number($(el).attr('colspan')) || 1);
          for (let dr = 0; dr < rowspan; dr += 1) {
            grid[r + dr] ??= [];
            for (let dc = 0; dc < colspan; dc += 1) grid[r + dr][c + dc] = cell;
          }
          c += colspan;
        });
    });
  return grid;
}

const HEADERS = {
  line: /^line(?: name)?$/i,
  terminals: /^terminals?$/i,
  stations: /^(?:no\.? of )?stations?$/i,
  length: /^(?:route )?(?:length|distance)\b/i,
  opens: /\bopening date\b/i,
};

function nearestHeading($, table) {
  let el = $(table);
  for (let hops = 0; hops < 400 && el.length; hops += 1) {
    const prev = el.prev();
    if (!prev.length) {
      el = el.parent();
      if (el.is('.mw-parser-output, body')) break;
      continue;
    }
    el = prev;
    if (el.is('h2, h3, h4, h5')) return cleanText(el.text());
    const inner = el.find('h2, h3, h4, h5').last();
    if (inner.length) return cleanText(inner.text());
  }
  return null;
}

/** Every table on the page that has line, station and length columns, as normalised rows. */
export function parseLineTables(html) {
  const $ = cheerio.load(html);
  const root = $('#mw-content-text .mw-parser-output').first().length ? $('#mw-content-text .mw-parser-output').first() : $.root();
  const tables = [];

  root.find('table.wikitable').each((_, table) => {
    const grid = tableGrid($, table);
    const headerRow = grid.findIndex((row) => row?.some((cell) => cell.header && HEADERS.stations.test(cell.text)));
    if (headerRow === -1) return;
    const header = grid[headerRow];
    const col = (re) => header.findIndex((cell) => cell?.header && re.test(cell.text));
    const lineCol = col(HEADERS.line);
    const stationsCol = col(HEADERS.stations);
    const lengthCol = col(HEADERS.length);
    const opensCol = col(HEADERS.opens);
    if (lineCol === -1 || lengthCol === -1) return;
    const terminalCols = header.map((cell, i) => (cell && HEADERS.terminals.test(cell.text) ? i : -1)).filter((i) => i !== -1);
    const unitless = /\bkm\b/i.test(header[lengthCol].text);

    // A title row is a single header cell spanning the table above the column headers.
    const titleRow = grid.slice(0, headerRow).find((row) => row?.length && row.every((cell) => cell === row[0]) && row[0].header);
    const caption = cleanText($(table).children('caption').text()) || null;
    const headerIds = new Set(grid.slice(0, headerRow + 1).flat().filter(Boolean).map((cell) => cell.id));

    const rows = [];
    for (let r = headerRow + 1; r < grid.length; r += 1) {
      const row = grid[r];
      if (!row?.length) continue;
      const lineCell = row[lineCol];
      if (!lineCell || headerIds.has(lineCell.id)) continue; // sub-header rows inherit a header cell
      if (row.every((cell) => cell === row[0])) continue; // a section title inside the table
      const line = lineCell.text;
      if (!line || /^(?:total|grand total|sub-?total)\b/i.test(line)) continue;
      const kmCell = row[lengthCol];
      const stationsCell = stationsCol === -1 ? null : row[stationsCol];
      const km = kmCell ? parseKm(kmCell.text, { unitless }) : null;
      const stations = stationsCell && !headerIds.has(stationsCell.id) ? parseCount(stationsCell.text) : null;
      const opens = opensCol === -1 ? null : row[opensCol]?.text ?? null;
      rows.push({
        line,
        lineKey: lineKey(line),
        from: terminalCols[0] !== undefined ? row[terminalCols[0]]?.text ?? null : null,
        to: terminalCols[1] !== undefined ? row[terminalCols[1]]?.text ?? null : null,
        km,
        stations,
        kmCell: kmCell?.id ?? null,
        stationsCell: stationsCell?.id ?? null,
        rawKm: kmCell?.text ?? null,
        rawStations: stationsCell?.text ?? null,
        when: parseWhen(opens),
        rawWhen: opens,
        trusted: km !== null && stations !== null,
      });
    }
    tables.push({ title: titleRow?.[0].text ?? caption ?? nearestHeading($, table), heading: nearestHeading($, table), rows });
  });
  return tables;
}

const anyOf = (value) => (Array.isArray(value) ? value : [value]).map(words);
const tableMatches = (table, name) => new RegExp(`^${words(name).replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}])`, 'u').test(words(table.title ?? ''));

/* A terminal cell can carry a station's new and old names ("Sri Balagangadharanatha Swamiji Stn.,
   Hosahalli", "N.S. Palya - JP Nagar 4th Phase"), so it matches a name that equals the whole cell
   or one of its parts. */
const terminalNames = (text) => [text, ...String(text ?? '').split(/,|\/|\(|\)|\s[-–]\s/)].map(words).filter(Boolean);
const terminalIs = (text, names) => terminalNames(text).some((n) => names.includes(n));

function rowMatches(row, spec) {
  if (row.lineKey !== lineKey(spec.line)) return false;
  if (spec.from === undefined && spec.to === undefined) return true;
  const from = anyOf(spec.from);
  const to = anyOf(spec.to);
  return (terminalIs(row.from, from) && terminalIs(row.to, to)) || (terminalIs(row.to, from) && terminalIs(row.from, to));
}

/**
 * The length and station count Wikipedia gives for one corridor, summed over the rows its matcher
 * selects (each table cell counted once, so a rowspanned length is not double-counted), and the date
 * its last section opened or is due, which is null while any section has no date.
 * Returns { km, stations, completes, rawKm, rawStations, rawWhen, rows, table } or, when the rows
 * cannot be trusted, { km: null, stations: null, completes: null, reason }.
 */
export function matchCorridor(tables, match) {
  const unread = (reason, table) => ({ km: null, stations: null, completes: null, reason, table });
  if (!match) return unread('no Wikipedia row matcher is configured for this corridor');
  const table = tables.find((t) => tableMatches(t, match.table));
  if (!table) return unread(`no line table titled "${match.table}" was found`);
  const picked = [];
  for (const spec of match.rows) {
    const rows = table.rows.filter((row) => rowMatches(row, spec));
    if (!rows.length || rows.some((row) => !row.trusted)) return unread(UNTRUSTED_ROW, table.title);
    picked.push(...rows);
  }
  const sumDistinct = (valueKey, cellKey, rawKey) => {
    const seen = new Map();
    for (const row of picked) if (!seen.has(row[cellKey])) seen.set(row[cellKey], row);
    const cells = [...seen.values()];
    return { total: cells.reduce((s, row) => s + row[valueKey], 0), raw: cells.map((row) => row[rawKey]).join(' + ') };
  };
  const km = sumDistinct('km', 'kmCell', 'rawKm');
  const stations = sumDistinct('stations', 'stationsCell', 'rawStations');
  const dates = picked.map((row) => row.when);
  return {
    km: Math.round(km.total * 100) / 100,
    stations: stations.total,
    completes: dates.every(Boolean) ? dates.sort().at(-1) : null,
    rawKm: km.raw,
    rawStations: stations.raw,
    rawWhen: [...new Set(picked.map((row) => row.rawWhen).filter(Boolean))].join(' + ') || null,
    rows: picked.length,
    table: table.title,
  };
}

/** Network totals from the infobox: "System length" and "Number of stations", operational figures only. */
export function parseInfoboxTotals(html) {
  const $ = cheerio.load(html);
  const fields = {};
  $('table.infobox')
    .first()
    .find('tr')
    .each((_, tr) => {
      const label = cleanText($(tr).children('th').first().text());
      const td = $(tr).children('td').first();
      if (label && td.length) fields[label.toLowerCase()] = cellText($, td);
    });

  const lengthText = fields['system length'] ?? null;
  const stationsText = fields['number of stations'] ?? null;
  let km = null;
  if (lengthText) {
    const operational = lengthText.match(/operational\W*([\d.,]+\s*km)/i) ?? lengthText.match(/([\d.,]+\s*km)\s*\(?[^;]*?\)?\s*\(?operational/i);
    km = parseKm(operational ? operational[1] : lengthText);
  }
  let stations = null;
  if (stationsText) {
    const operational = stationsText.match(/(\d[\d,]*)\s*\(\s*operational/i);
    const first = stationsText.match(/^(\d[\d,]*)\b/);
    const n = operational?.[1] ?? first?.[1];
    stations = n ? Number(n.replace(/,/g, '')) : null;
  }
  return { km, stations, rawKm: lengthText, rawStations: stationsText };
}

/** The HTML of an article from either the action=parse API (JSON) or the article page itself. */
export function articleHtml(body) {
  const trimmed = body.trimStart();
  if (!trimmed.startsWith('{')) return body;
  const data = JSON.parse(trimmed);
  const text = data?.parse?.text;
  return typeof text === 'string' ? text : text?.['*'] ?? '';
}

/* The corridor a row belongs to: the one whose matcher selects it, or else the one named after the
   line, which is how an extension beyond a corridor's curated scope still finds its line. */
function corridorOf(table, row, corridors) {
  const selects = (c) => c.wikipedia && tableMatches(table, c.wikipedia.table) && c.wikipedia.rows.some((spec) => rowMatches(row, spec));
  return corridors.find(selects) ?? corridors.find((c) => lineKey(c.name) === row.lineKey) ?? null;
}

/** Every trusted row of the tables that date their sections, with the date it opened or is due. */
function sectionsOf(tables, corridors) {
  return tables
    .filter((table) => table.rows.some((row) => row.when))
    .flatMap((table) =>
      table.rows
        .filter((row) => row.trusted)
        .map((row) => ({
          lineId: corridorOf(table, row, corridors)?.id ?? null,
          line: row.line,
          name: `${row.from} – ${row.to}`,
          km: row.km,
          stations: row.stations,
          opens: row.when,
          raw: [row.rawKm, row.rawStations, row.rawWhen].filter(Boolean).join(' | '),
        })),
    );
}

/** Parses one article into network totals, per-corridor figures and dated sections. */
export function parseWikipediaArticle(html, corridors) {
  const tables = parseLineTables(html);
  return {
    tables,
    network: parseInfoboxTotals(html),
    corridors: corridors.map((c) => ({ id: c.id, ...matchCorridor(tables, c.wikipedia) })),
    sections: sectionsOf(tables, corridors),
  };
}
