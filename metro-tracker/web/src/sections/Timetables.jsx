import { useEffect, useRef, useState } from 'react';
import { CITIES } from '../data/live.js';
import { TIMETABLE } from '../data/race.js';
import { UNAVAILABLE } from '../lib/format.js';
import useEntrance from '../lib/useEntrance.js';
import { showLead } from '../three/live.js';

const INK = { BLR: 'var(--blr)', MAA: 'var(--maa)' };

/* Each city's sanctioned network as a length of track, filled to the
   kilometres in service on the chosen date. */
function Track({ code, city, longest }) {
  return (
    <div>
      <p className="t-small flex justify-between gap-4">
        <span style={{ color: INK[code] }} className="font-semibold">
          {CITIES[code].name}
        </span>
        <span className="figures text-muted">
          {city.km === null ? UNAVAILABLE : `${city.km.toFixed(1)} of ${city.of.toFixed(1)} km`}
        </span>
      </p>
      <div className="mt-2 h-3 bg-[var(--tint-2)]" style={{ width: `${(city.of / longest) * 100}%` }}>
        <div className="h-full transition-[width] duration-700 ease-[var(--ease-out)]" style={{ width: `${(city.km / city.of) * 100}%`, background: INK[code] }} />
      </div>
    </div>
  );
}

/* The live thing: pick a date and see where each city would stand if every
   corridor opens on the date it has published. */
export default function Timetables() {
  const ref = useEntrance();
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const m = TIMETABLE[active];
  const longest = Math.max(CITIES.BLR.sanctionedKm, CITIES.MAA.sanctionedKm);

  // The two trains beside the panel stand as far apart as the two networks would be.
  useEffect(() => showLead(m.lead), [m.lead]);

  const onKey = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next = null;
    if (step) next = (active + step + TIMETABLE.length) % TIMETABLE.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = TIMETABLE.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section ref={ref} id="timetables" data-lead={m.lead} aria-labelledby="timetables-title" className="relative grid min-h-[100svh] lg:grid-cols-2">
      {/* The trains stand in this half; on a narrow screen they sit above the panel, leaving room
          for the dates, so that choosing one is seen to move them. The panel has the page's
          ground behind it, so the line, which widens towards the reader, ends where the words begin. */}
      <div className="stage-gap aspect-square max-h-[50svh] w-full lg:aspect-auto lg:max-h-none" aria-hidden="true" />
      <div className="page-x flex flex-col justify-between gap-12 bg-ground py-[12svh] lg:py-[14svh]">
        <div role="tablist" aria-label="Date" onKeyDown={onKey} data-enter className="flex flex-wrap gap-x-6 gap-y-2">
          {TIMETABLE.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => (tabs.current[i] = el)}
              type="button"
              role="tab"
              id={`tt-tab-${t.id}`}
              aria-selected={i === active}
              aria-controls="tt-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`t-lead cursor-pointer py-2 transition-colors ${i === active ? 'text-ink underline decoration-2 underline-offset-[0.35em]' : 'text-muted hover:text-ink'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div id="tt-panel" role="tabpanel" aria-labelledby={`tt-tab-${m.id}`} data-enter>
          <h2 id="timetables-title" className="t-head max-w-[12ch]">
            If every date holds
          </h2>
          <p className="t-body mt-12 max-w-[34ch]" aria-live="polite">
            {m.text}
          </p>
          <div className="mt-10 max-w-[30rem] space-y-6">
            <Track code="BLR" city={m.cities.BLR} longest={longest} />
            <Track code="MAA" city={m.cities.MAA} longest={longest} />
          </div>
        </div>

        <div data-enter className="grid grid-cols-2">
          {['BLR', 'MAA'].map((code) => (
            <div key={code} className={`flex min-h-[96px] flex-col justify-center px-5 py-4 ${code === 'BLR' ? 'bg-ink text-ground' : 'bg-surface text-ink'}`}>
              <span className="t-small font-semibold">{CITIES[code].name}</span>
              <span className="t-lead figures">{m.cities[code].km === null ? UNAVAILABLE : `${m.cities[code].km.toFixed(1)} km · ${m.cities[code].share}%`}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
