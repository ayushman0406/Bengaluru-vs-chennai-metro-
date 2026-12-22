import { checkNote, crossCheck, crossCheckDate, dateNote } from './parse.js';

/* What each scraped metric is checked against. Network metrics belong to a metro, the rest to a corridor. */
const CURATED = {
  wiki_network_km: { unit: 'km', of: (metro) => metro.networkKm },
  wiki_network_stations: { unit: 'stations', of: (metro) => metro.networkStations },
  wiki_length_km: { unit: 'km', of: (corridor) => corridor.plannedKm },
  wiki_stations: { unit: 'stations', of: (corridor) => corridor.plannedStations },
  wiki_completes: { unit: 'date', of: (corridor) => corridor.opened ?? corridor.expected },
};

/** Checks one reading against the curated baseline: { baseline, diffPct, confidence, note }. */
export function check(baseline, { metro, lineId, metric, value, reason }) {
  const { unit, of } = CURATED[metric];
  const owner = lineId ? baseline.corridors.find((c) => c.id === lineId) : baseline.metros.find((m) => m.code === metro);
  const curated = (owner && of(owner)) ?? null;
  if (unit === 'date') {
    const confidence = crossCheckDate(value, curated);
    return { baseline: curated, diffPct: null, confidence, note: dateNote({ when: value, baseline: curated, confidence, reason }) };
  }
  const { confidence, diffPct } = crossCheck(value, curated);
  return { baseline: curated, diffPct, confidence, note: checkNote({ value, baseline: curated, confidence, diffPct, unit, reason }) };
}
