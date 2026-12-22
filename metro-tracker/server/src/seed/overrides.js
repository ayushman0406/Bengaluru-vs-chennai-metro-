/* What the curated snapshot (web/src/data/overview.js) does not carry, kept by hand:
   source URLs for figures overview.js states without one, and where on Wikipedia each
   corridor is described. Never put a figure here. Figures live in overview.js, and a
   source URL goes here only after the figure was checked at that URL. */

const WIKI_BLR = 'https://en.wikipedia.org/wiki/Namma_Metro';
const WIKI_MAA = 'https://en.wikipedia.org/wiki/Chennai_Metro';

/** Network totals (route km and stations in service). */
export const NETWORK_SOURCES = {
  BLR: { url: WIKI_BLR, note: 'Route length and stations in service, interchange stations counted once. Compared with the infobox of the Wikipedia article on every scrape.' },
  MAA: { url: WIKI_MAA, note: 'Route length and stations in service, interchange stations counted once. Compared with the infobox of the Wikipedia article on every scrape.' },
};

/** What the source said about a section opening, keyed by `${metro}|${line}|${date}` as in OPENINGS. */
export const OPENING_NOTES = {
  'MAA|Yellow Line|2026-10-11': 'Phase 2 table on 2 Nov 2026: Poonamallee Bypass–Vadapalani, 14.64 km, 11 stations, opened 11 October 2026.',
  'BLR|Yellow Line|2025-08-11': 'Phase 2 sections table on 2 Nov 2026: Rashtreeya Vidyalaya Road–Delta Electronics Bommasandra, 19.15 km, 16 stations, opened 11 August 2025.',
  'BLR|Green Line|2024-11-07': 'Phase 2 sections table on 2 Nov 2026: Nagasandra–Madavara, 3.14 km, 3 stations, opened 7 November 2024.',
  'MAA|Blue Line Extension|2022-03-13': 'Phase 1 table on 2 Nov 2026: Washermanpet–Wimco Nagar (8.57 km, 8 stations, 14 February 2021) and Wimco Nagar–Wimco Nagar Depot (0.5 km, 1 station, 13 March 2022). The opening is dated to the final station.',
};

/** Phase costs. Empty until a URL has been checked: overview.js names its cost sources in each
 *  note (PIB releases, Business Standard) but gives no links. */
export const PHASE_SOURCES = {};

/* Which rows of the Wikipedia line tables describe each corridor's curated scope.
   `table` is matched against the start of a table's title row ("Phase 1 network", "Phase 2"),
   `line` against the "Line" column ("Purple", "Yellow Line"), and `from`/`to`, when given,
   against the terminal columns, so a corridor can be one phase's sections of a longer line.
   Lines get renamed on Wikipedia, so a matcher that stops matching reports the figure as
   unavailable rather than guessing. */
export const WIKIPEDIA_ROWS = {
  'blr-purple': { table: 'Phase 1', rows: [{ line: 'Purple' }] },
  'blr-green': { table: 'Phase 1', rows: [{ line: 'Green' }] },
  'blr-yellow': { table: 'Phase 2', rows: [{ line: 'Yellow' }] },
  'blr-pink': { table: 'Phase 2', rows: [{ line: 'Pink' }] },
  'blr-blue': { table: 'Phase 2', rows: [{ line: 'Blue' }] },
  'blr-p3': {
    table: 'Phase 3',
    rows: [
      { line: 'Orange', from: 'Kempapura', to: 'JP Nagar 4th Phase' },
      // Wikipedia now lists this corridor as the Grey line, from "Sri Balagangadharanatha Swamiji Stn., Hosahalli".
      { line: 'Grey', from: 'Hosahalli', to: 'Kadabagere' },
    ],
  },
  'blr-p3a': { table: 'Phase 3', rows: [{ line: 'Red', from: ['Hebbal', 'Hebbala'], to: 'Sarjapura' }] },
  'maa-blue': {
    table: 'Phase 1',
    rows: [
      { line: 'Blue', from: 'Chennai Airport', to: 'Little Mount' },
      { line: 'Blue', from: 'Little Mount', to: 'AG–DMS' },
      { line: 'Blue', from: 'AG–DMS', to: 'Washermanpet' },
    ],
  },
  'maa-green': { table: 'Phase 1', rows: [{ line: 'Green' }] },
  'maa-bluex': {
    table: 'Phase 1',
    rows: [
      { line: 'Blue', from: 'Washermanpet', to: 'Wimco Nagar' },
      { line: 'Blue', from: 'Wimco Nagar', to: 'Wimco Nagar Depot' },
    ],
  },
  'maa-yellow': { table: 'Phase 2', rows: [{ line: 'Yellow' }] },
  'maa-purple': { table: 'Phase 2', rows: [{ line: 'Purple' }] },
  'maa-red': { table: 'Phase 2', rows: [{ line: 'Red' }] },
};
