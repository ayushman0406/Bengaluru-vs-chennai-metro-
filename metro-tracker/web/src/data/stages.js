import { CITIES, COMBINED, CORRIDORS, GAPS, OPENINGS, ROUNDS, SOURCES, UPDATED_LABEL } from './overview.js';
import { fig, monthLabel, rupees } from '../lib/format.js';

/* Headline figures for each chapter stage. Every value is derived from overview.js;
   missing values go through fig() and read "Not yet announced". */

const round = (id) => ROUNDS.find((r) => r.id === id);
const pct = (v) => (v == null ? fig(null) : `+${v.toFixed(1)}%`);
const latest = [...OPENINGS].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
const undated = CORRIDORS.filter((c) => c.expected == null && c.opened == null).length;
const count = (code) => CORRIDORS.filter((c) => c.metro === code).length;

export const STAGES = {
  cost: {
    station: 'Cost',
    title: `${rupees(COMBINED.overrunCr)} over budget`,
    lede: 'On the phases where a revised cost has actually been published.',
    stats: [
      { value: rupees(CITIES.BLR.overrunCr), label: `Bengaluru overrun · ${pct(CITIES.BLR.overrunPct)}`, city: 'BLR' },
      { value: rupees(CITIES.MAA.overrunCr), label: `Chennai overrun · ${pct(CITIES.MAA.overrunPct)}`, city: 'MAA' },
      { value: fig(round('costKm')?.blr?.label), label: 'Bengaluru cost per km', city: 'BLR' },
      { value: fig(round('costKm')?.maa?.label), label: 'Chennai cost per km · more underground', city: 'MAA' },
    ],
  },
  delays: {
    station: 'Delays',
    title: `${COMBINED.yearsLate} years late`,
    lede: 'Measured against the first deadline each corridor was promised, never a revised one.',
    stats: [
      { value: `${fig(CITIES.BLR.lateCorridors)} of ${fig(CITIES.BLR.totalCorridors)}`, label: 'Bengaluru corridors running late', city: 'BLR' },
      { value: `${fig(CITIES.MAA.lateCorridors)} of ${fig(CITIES.MAA.totalCorridors)}`, label: 'Chennai corridors running late', city: 'MAA' },
      { value: fig(round('worstDelay')?.blr?.label), label: 'Bengaluru worst single delay', city: 'BLR' },
      { value: fig(round('worstDelay')?.maa?.label), label: 'Chennai worst single delay', city: 'MAA' },
    ],
  },
  corridors: {
    station: 'Corridors',
    title: `${CORRIDORS.length} corridors on record`,
    lede: 'Every line either city has sanctioned, opened or promised.',
    stats: [
      { value: `${count('BLR')}`, label: 'Bengaluru corridors tracked', city: 'BLR' },
      { value: `${count('MAA')}`, label: 'Chennai corridors tracked', city: 'MAA' },
      { value: `${fig(CITIES.BLR.sanctionedKm)} km`, label: 'Bengaluru network sanctioned', city: 'BLR' },
      { value: `${undated}`, label: 'Unopened corridors with no announced date', city: null },
    ],
  },
  timeline: {
    station: 'Openings',
    title: `${COMBINED.opened24mKm} km opened in two years`,
    lede: 'Only openings with a recorded date and length count.',
    stats: [
      { value: fig(round('opened24')?.blr?.label), label: 'Bengaluru, last 24 months', city: 'BLR' },
      { value: fig(round('opened24')?.maa?.label), label: 'Chennai, last 24 months', city: 'MAA' },
      { value: latest ? monthLabel(latest.date.slice(0, 7)) : fig(null), label: latest ? `Latest opening · ${latest.line}` : 'Latest opening', city: latest?.metro ?? null },
      { value: `${OPENINGS.length}`, label: 'Openings on record', city: null },
    ],
  },
  sources: {
    station: 'Sources',
    title: `${SOURCES.length} sources, zero guesses`,
    lede: 'Nothing is estimated and nothing defaults to zero.',
    stats: [
      { value: `${SOURCES.length}`, label: 'Sources monitored', city: null },
      { value: `${GAPS.length}`, label: 'Phases with fields still unannounced', city: null },
      { value: UPDATED_LABEL, label: 'Last updated', city: null, small: true },
      { value: 'Not yet announced', label: 'What a missing figure says here', city: null, small: true },
    ],
  },
};
