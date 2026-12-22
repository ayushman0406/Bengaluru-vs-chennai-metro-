import { isDeepStrictEqual } from 'node:util';
import { longDate, timestampLabel, todayInIndia, whenLabel } from '../lib/dates.js';
import { CODES, buildOverview } from '../lib/overview.js';
import { lastReads, review, sourceStatuses } from '../lib/query.js';
import { sourceName } from '../lib/review.js';
import { importText, seedFrom } from './generate.js';
import { editLiterals } from './literals.js';

/* Turns a person's decisions into a new overview.js. Accepting a difference writes the figure;
   recompute() then works out every figure that follows from it, with the same code the API uses.
   Nothing is written to disk here: the caller gets the new text, or an error and no text. */

/* ---------- Figures that follow from other figures ---------- */

const CITY_FIGURES = ['overrunCr', 'overrunPct', 'yearsLate', 'delayMonths', 'sanctionedKm', 'costPerKm', 'lateCorridors', 'totalCorridors', 'worse'];
const NO_SCRAPE = { readAt: null, lastRun: null, sources: [], metrics: [], review: [], news: [] };
const byId = (list, id) => list.find((x) => x.id === id);

/** The text of overview.js with every figure that follows from the others worked out again. */
export async function recompute(text) {
  const page = await importText(text);
  const { seed, costs } = await seedFrom(text);
  const now = buildOverview({ ...seed, phases: costs.phases }, NO_SCRAPE);
  const doc = editLiterals(text);
  const settle = (path, was, is) => {
    if (!isDeepStrictEqual(was, is)) doc.set(path, is);
  };

  settle(['UPDATED_LABEL'], page.UPDATED_LABEL, now.UPDATED_LABEL);
  for (const code of CODES) for (const key of CITY_FIGURES) settle(['CITIES', code, key], page.CITIES[code][key], now.CITIES[code][key]);
  for (const key of Object.keys(page.COMBINED)) settle(['COMBINED', key], page.COMBINED[key], now.COMBINED[key]);
  settle(['SCORE'], page.SCORE, now.SCORE);
  for (const r of page.ROUNDS) for (const key of ['winner', 'blr', 'maa', 'note']) settle(['ROUNDS', r.id, key], r[key], byId(now.ROUNDS, r.id)[key]);
  settle(['NEXT_ROUND'], page.NEXT_ROUND, now.NEXT_ROUND);
  for (const p of page.PHASES) {
    const { overrunPct, costPerKm } = byId(now.PHASES, p.id);
    settle(['PHASES', p.id, 'overrunPct'], p.overrunPct, overrunPct);
    // The published cost per km was taken over a longer decimal length, so a 1% difference is rounding.
    if (Math.abs(costPerKm - p.costPerKm) > p.costPerKm * 0.01) doc.set(['PHASES', p.id, 'costPerKm'], costPerKm);
  }
  for (const c of page.CORRIDORS) for (const key of ['delayLabel', 'delayMonths']) settle(['CORRIDORS', c.id, key], c[key], byId(now.CORRIDORS, c.id)[key]);
  settle(['GAPS'], page.GAPS, now.GAPS);
  return doc.toString();
}

/** Every value that differs between two versions of the page: [{ path, from, to }]. */
export function differences(before, after) {
  const found = [];
  const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const keyed = (v) => (Array.isArray(v) && v.length && v.every((x) => x?.id) ? Object.fromEntries(v.map((x) => [x.id, x])) : v);
  const walk = (a, b, path) => {
    if (isDeepStrictEqual(a, b)) return;
    const [x, y] = [keyed(a), keyed(b)];
    if (!plain(x) || !plain(y)) found.push({ path: path.join('.'), from: a, to: b });
    else for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[key], y[key], [...path, key]);
  };
  walk({ ...before }, { ...after }, []);
  return found;
}

/* ---------- Decisions ---------- */

const fail = (message) => {
  throw new Error(message);
};

/** What to write for an accepted finding: the source's figure, or the corrected one given as `id=value`. */
function valueFor(f, given) {
  if (f.field === 'opening') {
    const day = given ?? f.source;
    return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) ? day : fail(`${f.id} needs a full date, YYYY-MM-DD, not "${given}".`);
  }
  if (f.kind === 'date') {
    if (given === undefined && f.source.length === 4) fail(`${sourceName(f.url)} gives only the year ${f.source}. Add the month you found: ${f.id}=${f.source}-MM`);
    const month = given ?? f.source.slice(0, 7);
    return /^\d{4}-(?:0[1-9]|1[0-2])$/.test(month) ? month : fail(`${f.id} needs a month, YYYY-MM, not "${given}".`);
  }
  const n = Number(given ?? f.source);
  if (!(n > 0) || (f.field === 'stations' && !Number.isInteger(n))) fail(`${f.id} needs ${f.field === 'stations' ? 'a whole number of stations' : 'a length in km'}, not "${given}".`);
  return n;
}

const CORRIDOR_KEY = { km: 'plannedKm', stations: 'plannedStations', due: 'expected', opened: 'opened' };
const CHANGED = {
  km: { name: 'Length', of: (v) => `${v} km` },
  stations: { name: 'Station count', of: String },
  due: { name: 'Due date', of: whenLabel },
  opened: { name: 'Opening date', of: whenLabel },
};
const COMPARED = 'Openings, lengths, stations and due dates were compared with their sources again on ';

/**
 * Applies decisions about the differences waiting in the database to the text of overview.js.
 *   accept  ids to write into the page, each optionally with a corrected value: 'blr-pink.due=2027-05'
 *   keep    ids where the page's figure stands; `why` is required and recorded
 *   source  the page a corrected value was found on, when it is not the source that raised it
 * The page is dated to the day the sources were read once something is accepted, or once nothing is
 * left to decide. Returns { text, kept, changes, waiting }.
 */
export async function decide({ db, text, kept, accept = [], keep = [], why = null, source = null }) {
  const { seed, costs } = await seedFrom(text);
  const open = review(db, { ...seed, phases: costs.phases, kept });
  const find = (id) => byId(open, id) ?? fail(`There is no difference called "${id}". ${open.length ? `Waiting: ${open.map((f) => f.id).join(', ')}.` : 'Nothing is waiting.'}`);
  const accepted = accept.map((arg) => {
    const [id, ...given] = arg.split('=');
    const finding = find(id);
    return { ...finding, value: valueFor(finding, given.length ? given.join('=') : undefined), from: source ?? finding.url };
  });
  const keeping = keep.map(find);
  if (keeping.length && !why) fail(`Say why the page is right, so the next person knows:\n  npm run review -- keep ${keep.join(' ')} --why "<reason>"`);
  if (source && !URL.canParse(source)) fail(`--source needs a full address, https://…, not "${source}".`);

  const reads = lastReads(db);
  // The page can only claim the day its older article was read, or a later opening it has just taken in.
  const on = [...reads.map((r) => todayInIndia(new Date(r))).slice(0, 1), ...accepted.filter((a) => a.field === 'opening').map((a) => a.value)].sort().at(-1);
  const decided = new Set([...accepted, ...keeping].map((f) => f.id));
  const waiting = open.filter((f) => !decided.has(f.id));
  const nextKept = [...kept.filter((k) => !decided.has(k.id)), ...keeping.map((f) => ({ id: f.id, page: f.page, source: f.source, on, why }))];
  if (!accepted.length && waiting.length) return { text, kept: nextKept, changes: [], waiting };

  const before = await importText(text);
  const page = structuredClone({ ...before });
  const doc = editLiterals(text);
  const set = (path, value) => {
    const [name, id, key] = path;
    doc.set(path, value);
    if (key) (Array.isArray(page[name]) ? byId(page[name], id) : page[name][id])[key] = value;
  };
  const addNote = (corridor, sentence) => set(['CORRIDORS', corridor.id, 'note'], `${corridor.note} ${sentence}`);

  for (const a of accepted) {
    const corridor = a.lineId ? byId(page.CORRIDORS, a.lineId) : null;
    if (a.field === 'opening') {
      if (!corridor) fail(`${a.id} is on a line this page does not have. Add the corridor to overview.js first.`);
      const { name, km, stations } = a.section;
      const opening = { metro: a.metro, line: corridor.name, name, date: a.value, stations, km, source: a.from };
      const later = page.OPENINGS.filter((o) => o.date >= a.value).length;
      doc.insert('OPENINGS', later, opening);
      page.OPENINGS.splice(later, 0, opening);
      if (a.network.km) set(['CITIES', a.metro, 'openKm'], a.network.km[1]);
      if (a.network.stations) set(['CITIES', a.metro, 'stations'], a.network.stations[1]);
      if (!corridor.opened) {
        set(['CORRIDORS', corridor.id, 'status'], a.finishes ? 'Operational' : 'Partly operational');
        if (a.finishes) {
          set(['CORRIDORS', corridor.id, 'opened'], a.value.slice(0, 7));
          set(['CORRIDORS', corridor.id, 'expected'], null);
        }
      }
      addNote(corridor, `${name} (${km} km, ${stations} stations) opened on ${longDate(a.value)}.`);
    } else if (!corridor) {
      set(['CITIES', a.metro, a.field === 'km' ? 'openKm' : 'stations'], a.value);
    } else {
      const { name, of } = CHANGED[a.field];
      set(['CORRIDORS', corridor.id, CORRIDOR_KEY[a.field]], a.value);
      if (a.kind === 'date') set(['CORRIDORS', corridor.id, 'source'], a.from);
      const change = a.page === null ? `${name} of ${of(a.value)} added` : `${name} changed from ${of(a.page)} to ${of(a.value)}`;
      addNote(corridor, `${change} on ${longDate(on)}, from ${sourceName(a.from)}.`);
    }
  }

  set(['UPDATED_AT'], on);
  set(['SCRAPED_LABEL'], timestampLabel(reads.at(-1)));
  for (const s of sourceStatuses(db)) if (s.status) for (const key of ['url', 'status', 'detail']) set(['SOURCES', s.id, key], s[key]);
  const [first, ...others] = page.RULES;
  set(['RULES'], [first, `${COMPARED}${longDate(on)}, and a person approved every change.`, ...others.filter((r) => !r.startsWith(COMPARED))]);

  const next = await recompute(doc.toString());
  if ((await recompute(next)) !== next) fail('The new figures do not agree with each other, so nothing was changed.');
  return { text: next, kept: nextKept, changes: differences(before, await importText(next)), waiting };
}
