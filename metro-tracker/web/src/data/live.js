import * as snapshot from './overview.js';

/* The figures the page reads. They start as the hand-checked snapshot in overview.js and are
   swapped for the API's (GET /api/overview from metro-tracker/server) only when it answers in the
   same shape and has scraped at least once. Anything else keeps the snapshot, whole: the two are
   never mixed. These are live bindings, so modules that import them after loadLiveOverview()
   settles see whichever set won. */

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
/** 'api' when the live figures are in use, otherwise 'snapshot'. */
export let DATA_SOURCE = 'snapshot';

const kind = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
const coversIds = (list, wanted) => {
  const ids = new Set(list.map((x) => x.id));
  return wanted.every((x) => ids.has(x.id));
};

function usable(live) {
  if (!live || typeof live.SCRAPED_LABEL !== 'string') return false;
  if (Object.entries(snapshot).some(([key, value]) => kind(live[key]) !== kind(value))) return false;
  return Boolean(live.CITIES.BLR && live.CITIES.MAA) && coversIds(live.CORRIDORS, snapshot.CORRIDORS) && coversIds(live.ROUNDS, snapshot.ROUNDS) && live.OPENINGS.length > 0;
}

/** Resolves to 'api' or 'snapshot'; never rejects. */
export async function loadLiveOverview({ timeoutMs = 2000 } = {}) {
  try {
    const res = await fetch('/api/overview', { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return DATA_SOURCE;
    const live = await res.json();
    if (!usable(live)) return DATA_SOURCE;
    ({ UPDATED_AT, UPDATED_LABEL, SCRAPED_LABEL, CITIES, COMBINED, SCORE, ROUNDS, NEXT_ROUND, PHASES, LINE_COLORS, CORRIDORS, OPENINGS, SOURCES, RULES, HEADLINES, GAPS } = live);
    DATA_SOURCE = 'api';
  } catch {
    /* no server running: the snapshot is the published record */
  }
  return DATA_SOURCE;
}
