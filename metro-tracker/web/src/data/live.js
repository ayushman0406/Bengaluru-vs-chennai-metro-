import * as snapshot from './overview.js';

/* The figures the page reads. They start as the hand-checked snapshot in overview.js and are
   swapped for the API's (GET /api/overview from metro-tracker/server) only when it has read its
   sources, its figures are no older, and every part has the shape the page draws. Anything else
   keeps the snapshot, whole: the two are never mixed. These are live bindings, so modules that
   import them after loadLiveOverview() settles see whichever set won. */

export let UPDATED_AT = snapshot.UPDATED_AT;
export let UPDATED_LABEL = snapshot.UPDATED_LABEL;
export let SCRAPED_LABEL = snapshot.SCRAPED_LABEL;
export let CITIES = snapshot.CITIES;
export let COMBINED = snapshot.COMBINED;
export let SCORE = snapshot.SCORE;
export let ROUNDS = snapshot.ROUNDS;
export let NEXT_ROUND = snapshot.NEXT_ROUND;
export let PHASES = snapshot.PHASES;
export let LINE_COLORS = snapshot.LINE_COLORS;
export let CORRIDORS = snapshot.CORRIDORS;
export let OPENINGS = snapshot.OPENINGS;
export let SOURCES = snapshot.SOURCES;
export let RULES = snapshot.RULES;
export let HEADLINES = snapshot.HEADLINES;
export let GAPS = snapshot.GAPS;
/** What the sources now say that these figures do not, waiting for a person to check. Only the API knows. */
export let REVIEW = [];
/** How the last reading of the sources went, in a sentence. Only the API knows. */
export let READING = null;
/** 'api' when the live figures are in use, otherwise 'snapshot'. */
export let DATA_SOURCE = 'snapshot';
/** Whether there is an API to ask again, even if it had nothing to show yet. */
export let API_FOUND = false;

const isObject = (v) => v !== null && typeof v === 'object';

/** The keys every entry of a list has, each with a value that shows its kind. */
const entryOf = (list) =>
  isObject(list[0]) ? Object.fromEntries(Object.keys(list[0]).filter((key) => list.every((x) => key in x)).map((key) => [key, list.find((x) => x[key] !== null)?.[key] ?? null])) : list[0];

/** Whether `given` can stand in for `model`: the same keys, holding the same kinds of thing. Any figure may be null, on either side. */
function fits(given, model) {
  if (Array.isArray(model)) return Array.isArray(given) && (!model.length || given.every((item) => fits(item, entryOf(model))));
  if (isObject(model)) return isObject(given) && !Array.isArray(given) && Object.keys(model).every((key) => key in given && fits(given[key], model[key]));
  return given === null || model === null ? !isObject(given) : typeof given === typeof model;
}

const covers = (list, wanted) => wanted.every(({ id }) => list.some((x) => x.id === id));
const usable = (live) =>
  typeof live.SCRAPED_LABEL === 'string' && fits(live, { ...snapshot }) && live.UPDATED_AT >= snapshot.UPDATED_AT && covers(live.CORRIDORS, snapshot.CORRIDORS) && covers(live.ROUNDS, snapshot.ROUNDS);

/** The API's answer, or null when there is none or the page could not draw it. */
async function ask(timeoutMs) {
  try {
    const res = await fetch('/api/overview', { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const live = await res.json();
    API_FOUND = true;
    return usable(live) ? live : null;
  } catch {
    return null; // no server running: the snapshot is the published record
  }
}

/** Resolves to 'api' or 'snapshot'; never rejects. */
export async function loadLiveOverview({ timeoutMs = 2000 } = {}) {
  const live = await ask(timeoutMs);
  if (live) {
    ({ UPDATED_AT, UPDATED_LABEL, SCRAPED_LABEL, CITIES, COMBINED, SCORE, ROUNDS, NEXT_ROUND, PHASES, LINE_COLORS, CORRIDORS, OPENINGS, SOURCES, RULES, HEADLINES, GAPS, REVIEW = [], READING = null } = live);
    DATA_SOURCE = 'api';
  }
  return DATA_SOURCE;
}

/** What a reader would see change: the figures a person curates, and the rounds worked out from them. */
const figuresOf = (page) =>
  JSON.stringify([
    Object.values(page.CITIES).map((c) => [c.openKm, c.stations]),
    page.CORRIDORS.map((c) => [c.id, c.status, c.plannedKm, c.plannedStations, c.original, c.expected, c.opened]),
    page.OPENINGS.map((o) => [o.metro, o.line, o.date, o.km, o.stations]),
    page.PHASES.map((p) => [p.id, p.sanctionedCr, p.currentCr]),
    page.ROUNDS.map((r) => [r.id, r.blr.label, r.maa.label]),
  ]);

/** Asks again. Resolves to the day the API's figures were checked when they differ from the ones on the page, otherwise null. */
export async function newFigures({ timeoutMs = 10_000 } = {}) {
  const live = await ask(timeoutMs);
  return live && figuresOf(live) !== figuresOf({ CITIES, CORRIDORS, OPENINGS, PHASES, ROUNDS }) ? live.UPDATED_AT : null;
}
