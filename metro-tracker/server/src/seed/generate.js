import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { OVERVIEW_PATH, ROOT, SEED_DIR } from '../config.js';
import { isMain } from '../lib/cli.js';
import { NETWORK_SOURCES, OPENING_SOURCES, PHASE_SOURCES, WIKIPEDIA_ROWS } from './overrides.js';

/* Builds the curated baseline (seed.json, costs.json) from the hand-checked snapshot the web app
   ships with, web/src/data/overview.js, so the page and the server can never hold two different
   sets of curated figures. Only inputs are copied: anything overview.js derives (scores, delays,
   rollups, cost per km) is recomputed by the server, and its 25 Aug 2026 scrape notes are left
   out because they are scrape history, not baseline. */

export const SEED_FILE = path.join(SEED_DIR, 'seed.json');
export const COSTS_FILE = path.join(SEED_DIR, 'costs.json');

const CORRIDOR_GAPS = {
  original_completion_date: (c) => c.original,
  planned_length_km: (c) => c.plannedKm,
  planned_stations: (c) => c.plannedStations,
};

/** 'Phase 1 & 2' → the ids of Phase 1 and Phase 2 of that metro; [] when any part was never sanctioned. */
function phaseIdsFor(corridor, phases) {
  const own = phases.filter((p) => p.metro === corridor.metro);
  const exact = own.find((p) => p.name === corridor.phase);
  if (exact) return [exact.id];
  const parts = corridor.phase.split('&').map((part, i) => (i === 0 ? part.trim() : `Phase ${part.trim()}`));
  const ids = parts.map((name) => own.find((p) => p.name === name)?.id);
  return ids.every(Boolean) ? ids : [];
}

export async function generateSeed(overviewPath = OVERVIEW_PATH) {
  const text = readFileSync(overviewPath, 'utf8');
  const sha256 = createHash('sha256').update(text).digest('hex');
  const snap = await import(`${pathToFileURL(overviewPath).href}?v=${sha256.slice(0, 12)}`);
  const warnings = [];

  const generatedFrom = {
    file: path.relative(path.resolve(ROOT, '../..'), overviewPath),
    sha256,
    snapshotUpdatedAt: snap.UPDATED_AT,
  };

  const phases = snap.PHASES.map((p, i) => {
    const revised = p.overrunPct !== null && p.overrunPct !== undefined;
    if (!revised && p.currentCr !== p.sanctionedCr) {
      warnings.push(`${p.id}: no overrun is claimed but currentCr (${p.currentCr}) differs from sanctionedCr (${p.sanctionedCr}); treated as unrevised`);
    }
    const knownGaps = snap.GAPS.filter((g) => g.metro === p.metro && g.name === p.name).flatMap((g) => g.missing);
    return {
      id: p.id,
      metro: p.metro,
      name: p.name,
      km: p.km ?? null,
      sanctionedCr: p.sanctionedCr ?? null,
      sanctionedYear: p.sanctionedYear ?? null,
      revisedCr: revised ? p.currentCr : null,
      revisedYear: revised ? p.currentYear : null,
      stillRising: Boolean(p.stillRising),
      knownGaps,
      sourceUrl: PHASE_SOURCES[p.id]?.url ?? null,
      sourceNote: PHASE_SOURCES[p.id]?.note ? `${p.note} ${PHASE_SOURCES[p.id].note}` : p.note,
      sort: i,
    };
  });

  const metros = Object.values(snap.CITIES).map((c, i) => ({
    code: c.code,
    name: c.name,
    system: c.system,
    agency: c.agency,
    opened: c.opened ?? null,
    color: c.color,
    fill: c.fill,
    networkKm: c.openKm ?? null,
    networkStations: c.stations ?? null,
    sourceUrl: NETWORK_SOURCES[c.code]?.url ?? null,
    sourceNote: NETWORK_SOURCES[c.code]?.note ?? null,
    sort: i,
  }));

  const corridors = snap.CORRIDORS.map((c, i) => {
    if (!WIKIPEDIA_ROWS[c.id]) warnings.push(`${c.id}: no Wikipedia row matcher in overrides.js, so it is never cross-checked`);
    const phaseIds = phaseIdsFor(c, phases);
    if (!phaseIds.length) warnings.push(`${c.id}: "${c.phase}" is not a sanctioned phase, so its length is outside the sanctioned network`);
    return {
      id: c.id,
      metro: c.metro,
      name: c.name,
      terminals: c.terminals ?? null,
      phase: c.phase,
      phaseIds,
      status: c.status ?? null,
      plannedKm: c.plannedKm ?? null,
      plannedStations: c.plannedStations ?? null,
      original: c.original ?? null,
      expected: c.expected ?? null,
      opened: c.opened ?? null,
      color: snap.LINE_COLORS[c.name] ?? null,
      sourceUrl: c.source ?? null,
      sourceNote: c.note ?? null,
      wikipedia: WIKIPEDIA_ROWS[c.id] ?? null,
      sort: i,
    };
  });

  for (const g of snap.GAPS) {
    const corridor = corridors.find((c) => c.metro === g.metro && c.name === g.name);
    if (!corridor) {
      if (!phases.some((p) => p.metro === g.metro && p.name === g.name)) warnings.push(`GAPS entry ${g.metro} ${g.name} matches no corridor or phase`);
      continue;
    }
    const computed = Object.keys(CORRIDOR_GAPS).filter((field) => CORRIDOR_GAPS[field](corridor) === null);
    const listed = [...g.missing].sort().join(', ');
    if (computed.sort().join(', ') !== listed) warnings.push(`${corridor.id}: GAPS lists [${listed}] but the null fields are [${computed.join(', ')}]`);
  }

  const openings = snap.OPENINGS.map((o) => {
    const corridor = corridors.find((c) => c.metro === o.metro && c.name === o.line);
    if (!corridor) warnings.push(`opening "${o.name}" names no known corridor (${o.metro} ${o.line})`);
    const source = OPENING_SOURCES[`${o.metro}|${o.line}|${o.date}`];
    return {
      metro: o.metro,
      corridorId: corridor?.id ?? null,
      line: o.line,
      name: o.name,
      date: o.date,
      stations: o.stations ?? null,
      km: o.km ?? null,
      sourceUrl: source?.url ?? null,
      sourceNote: source?.note ?? null,
    };
  });

  const seed = {
    generatedFrom,
    curatedAt: snap.UPDATED_AT,
    metros,
    corridors,
    openings,
    lineColors: snap.LINE_COLORS,
    rounds: snap.ROUNDS.map(({ id, name, direction, scored, note }) => ({ id, name, direction, scored: scored !== false, note })),
    rules: snap.RULES,
  };
  const costs = { generatedFrom, phases };
  return { seed, costs, warnings };
}

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** Writes seed.json and costs.json; returns which files actually changed. */
export function writeSeed({ seed, costs }) {
  const changed = [];
  for (const [file, value] of [
    [SEED_FILE, seed],
    [COSTS_FILE, costs],
  ]) {
    const next = json(value);
    if (!existsSync(file) || readFileSync(file, 'utf8') !== next) {
      writeFileSync(file, next);
      changed.push(path.basename(file));
    }
  }
  return changed;
}

if (isMain(import.meta.url)) {
  const result = await generateSeed();
  const changed = writeSeed(result);
  console.log(`Baseline generated from ${result.seed.generatedFrom.file} (curated ${result.seed.curatedAt}).`);
  console.log(changed.length ? `Updated: ${changed.join(', ')}` : 'seed.json and costs.json were already current.');
  for (const w of result.warnings) console.warn(`  note: ${w}`);
}
