import { CITIES, ROUNDS } from './overview.js';
import { BATTLES } from './battles.js';
import { fig, rupees } from '../lib/format.js';

/* The ride, one important fact per stop. Chapters come from the battle groups,
   stations from the scored rounds; every figure is read from overview.js. The
   only writing here is the question each station asks. */

const QUESTIONS = {
  network: 'How much metro is actually running?',
  stations: 'Where can more people board?',
  opened24: 'Who opened new line in the last two years?',
  delivered: 'How much of what was promised is open?',
  costKm: 'What does one kilometre cost?',
  overrun: 'How far over budget?',
  avgDelay: 'How late is a typical late line?',
  worstDelay: 'What is the worst delay?',
};

// Extra context under a value, where the data has it.
const SUBLINE = {
  overrun: (code) => `${rupees(CITIES[code].overrunCr)} over sanction`,
  stations: (code) => CITIES[code].system,
  network: (code) => `${fig(CITIES[code].sanctionedKm)} km sanctioned`,
};

export const CHAPTERS = BATTLES.map((b, ci) => ({
  id: `chapter-${b.id}`,
  number: String(ci + 1).padStart(2, '0'),
  title: b.short,
  thesis: b.title,
  verdict: b.leader
    ? `${CITIES[b.leader].name} takes ${b.leader === 'BLR' ? b.blrWins : b.maaWins} of ${b.rows.length}.`
    : `Split ${b.blrWins}–${b.maaWins}.`,
  leader: b.leader,
  stations: b.rows.map((r) => ({
    id: `round-${r.id}`,
    roundId: r.id,
    question: QUESTIONS[r.id] || r.name,
    name: r.name,
    winner: r.winner,
    rule: r.direction === 'more' ? 'Higher wins' : 'Lower wins',
    note: r.note,
    blr: { value: fig(r.blr?.label), sub: SUBLINE[r.id]?.('BLR') ?? null },
    maa: { value: fig(r.maa?.label), sub: SUBLINE[r.id]?.('MAA') ?? null },
  })),
}));

/* Every station in ride order, with its running score once it has been decided. */
export const STATIONS = (() => {
  const out = [];
  let blr = 0;
  let maa = 0;
  for (const ch of CHAPTERS) {
    for (const st of ch.stations) {
      if (st.winner === 'BLR') blr += 1;
      else if (st.winner === 'MAA') maa += 1;
      out.push({ ...st, chapter: ch.id, order: out.length + 1, tally: { blr, maa } });
    }
  }
  return out;
})();
