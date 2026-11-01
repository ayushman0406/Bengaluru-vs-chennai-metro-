import { ROUNDS } from './overview.js';

/* The three battles are groupings of the eight scored rounds. Every figure shown
   comes from ROUNDS; nothing here is a number of its own. */
const GROUPS = [
  {
    id: 'scale',
    short: 'Scale',
    title: 'Network scale and delivery',
    rounds: ['network', 'stations', 'opened24', 'delivered'],
  },
  {
    id: 'cost',
    short: 'Cost',
    title: 'Cost discipline',
    rounds: ['costKm', 'overrun'],
  },
  {
    id: 'delays',
    short: 'Delays',
    title: 'Deadlines and delays',
    rounds: ['avgDelay', 'worstDelay'],
  },
];

export const BATTLES = GROUPS.map((g) => {
  const rows = g.rounds.map((id) => ROUNDS.find((r) => r.id === id)).filter(Boolean);
  const blrWins = rows.filter((r) => r.winner === 'BLR').length;
  const maaWins = rows.filter((r) => r.winner === 'MAA').length;
  const leader = blrWins === maaWins ? null : blrWins > maaWins ? 'BLR' : 'MAA';
  return { ...g, rows, blrWins, maaWins, leader };
});
