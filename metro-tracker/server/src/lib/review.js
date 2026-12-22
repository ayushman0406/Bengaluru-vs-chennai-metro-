import { addMonths, longDate, todayInIndia, whenLabel } from './dates.js';

/* What the sources say that the page does not. Each finding is one decision for a person: accept it
   into overview.js, or keep the page's figure. Pure, so the same list serves the command line, the
   API and the page.

   A finding: { id, kind: 'opening' | 'date' | 'figure', metro, lineId, field, page, source, text, url,
   readAt, kept }, where `page` is null when the page has nothing to compare with and `kept` is the
   decision to leave the page as it is, for as long as the source goes on saying the same. An opening adds `section`,
   `finishes` (it completes its corridor) and `network`, the totals it moves. */

const FIELDS = {
  wiki_network_km: { field: 'km', unit: 'km' },
  wiki_network_stations: { field: 'stations', unit: 'stations' },
  wiki_length_km: { field: 'km', unit: 'km' },
  wiki_stations: { field: 'stations', unit: 'stations' },
  wiki_completes: { field: 'due', unit: 'date' },
};

// A ribbon-cutting and the first passengers can be days apart, and sources date an opening to either.
const SAME_OPENING_DAYS = 60;
// Below this, two lengths differ only in how they were rounded.
const ROUNDING_KM = 0.1;

const daysApart = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;
/** Who a sentence credits: "Wikipedia", or the site's own address. */
export const sourceName = (url) => (new URL(url).host.endsWith('wikipedia.org') ? 'Wikipedia' : new URL(url).host.replace(/^www\./, ''));

export function findings({ baseline, metrics, sections }) {
  const corridor = (id) => baseline.corridors.find((c) => c.id === id);
  const metro = (code) => baseline.metros.find((m) => m.code === code);
  // Both cities have a Blue Line and a Green Line, so a line is always named with its city.
  const city = (code) => `${metro(code).name}’s`;

  /* ---------- Openings: a section with a full date that has passed, which the page does not list ---------- */

  const windowStart = addMonths(baseline.curatedAt, -24); // an older one can no longer move a figure
  const opened = (s) => s.opens?.length === 10 && s.opens <= todayInIndia(new Date(s.fetchedAt)) && s.opens > windowStart;
  const listed = (s) => baseline.openings.some((o) => o.metro === s.metro && o.corridorId === s.lineId && daysApart(o.date, s.opens) <= SAME_OPENING_DAYS);

  const networkChange = (code) => {
    const read = (metric) => metrics.find((m) => m.metro === code && m.lineId === null && m.metric === metric)?.value ?? null;
    const { networkKm, networkStations } = metro(code);
    const [km, stations] = [read('wiki_network_km'), read('wiki_network_stations')];
    return {
      km: km !== null && networkKm !== null && Math.abs(km - networkKm) >= ROUNDING_KM ? [networkKm, km] : null,
      stations: stations !== null && stations !== networkStations ? [networkStations, stations] : null,
    };
  };

  // A corridor whose completion is a day, not a month to come, has opened every one of its sections.
  const finished = (lineId) => metrics.find((m) => m.lineId === lineId && lineId !== null && m.metric === 'wiki_completes')?.value?.length === 10;

  const openings = sections
    .filter((s) => opened(s) && !listed(s))
    .map((s) => {
      const line = `${city(s.metro)} ${s.lineId ? corridor(s.lineId).name : s.line.replace(/( line)?$/i, ' line')}`;
      return {
        id: `${s.lineId ?? s.metro.toLowerCase()}.opening.${s.opens}`,
        kind: 'opening',
        metro: s.metro,
        lineId: s.lineId,
        field: 'opening',
        page: null,
        source: s.opens,
        section: { name: s.name, km: s.km, stations: s.stations },
        finishes: finished(s.lineId),
        network: networkChange(s.metro),
        text: `${sourceName(s.url)} lists a new stretch of ${line}, ${s.name}, opened on ${longDate(s.opens)}: ${s.km} km, ${s.stations} stations. This page does not have it yet.`,
        url: s.url,
        readAt: s.fetchedAt,
      };
    });

  /* ---------- Figures and dates that disagree, or that the page does not have ---------- */

  const explained = new Set(openings.map((o) => o.metro)); // network totals that a new opening accounts for
  const differences = metrics
    .filter((m) => (m.confidence === 'low' || m.confidence === 'unchecked') && !(m.lineId === null && explained.has(m.metro)))
    // A finished corridor that the page still calls unfinished is covered by its openings, not by a due date.
    .filter((m) => !(m.metric === 'wiki_completes' && !corridor(m.lineId).opened && finished(m.lineId)))
    .map((m) => {
      const { unit } = FIELDS[m.metric];
      const field = unit === 'date' && corridor(m.lineId).opened ? 'opened' : FIELDS[m.metric].field;
      const subject = `${city(m.metro)} ${m.lineId ? corridor(m.lineId).name : 'network'}`;
      const says = sourceName(m.url);
      const text = {
        date: () => `${says} has ${subject} ${field === 'due' ? 'due' : 'opened'} in ${whenLabel(m.value)}. This page ${m.baseline === null ? 'has no date' : `says ${whenLabel(m.baseline)}`}.`,
        km: () => `${says} puts ${subject} at ${m.value} km. This page ${m.baseline === null ? 'has no figure' : `says ${m.baseline} km`}.`,
        stations: () => `${says} gives ${subject} ${m.value} stations. This page ${m.baseline === null ? 'has no figure' : `says ${m.baseline}`}.`,
      }[unit]();
      return {
        id: `${m.lineId ?? m.metro.toLowerCase()}.${field}`,
        kind: unit === 'date' ? 'date' : 'figure',
        metro: m.metro,
        lineId: m.lineId,
        field,
        page: m.baseline,
        source: m.value,
        text,
        url: m.url,
        readAt: m.fetchedAt,
      };
    });

  const rank = (f) => (f.kind === 'opening' ? 0 : f.page === null ? 3 : f.kind === 'date' ? 1 : 2);
  const decision = (f) => baseline.kept?.find((k) => k.id === f.id && k.source === f.source) ?? null;
  return [...openings, ...differences].map((f) => ({ ...f, kept: decision(f) })).sort((a, b) => rank(a) - rank(b));
}
