import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CITIES, NEXT_ROUND } from '../data/overview.js';
import SplitWords from '../components/SplitWords.jsx';
import { sideReveal } from '../lib/sideReveal.js';
import Cost from './Cost.jsx';
import Delays from './Delays.jsx';
import Corridors from './Corridors.jsx';
import Sources from './Sources.jsx';

// Recharts is the heaviest dependency and only the openings chart needs it.
const Timeline = lazy(() => import('./Timeline.jsx'));

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };

function NextRound() {
  return (
    <div className="grid gap-4 p-4 sm:p-8 md:grid-cols-2">
      {['BLR', 'MAA'].map((code) => (
        <article key={code} className="card overflow-hidden p-6">
          <span className="absolute inset-x-0 top-0 h-1" style={{ background: ACCENT[code] }} aria-hidden="true" />
          <h3 className="text-lg font-extrabold tracking-tight text-ink">What would move {CITIES[code].name}</h3>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink-body">
            {NEXT_ROUND[code].map((t) => (
              <li key={t} className="glass-row border-l-4 p-3" style={{ borderLeftColor: ACCENT[code] }}>
                {t}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

const PANELS = [
  { id: 'next', title: 'What would change the score', line: 'The closest rounds to flipping, for each city.', Body: NextRound },
  { id: 'cost', title: 'Cost, phase by phase', line: 'Sanctioned against revised cost for every phase.', Body: Cost },
  { id: 'delays', title: 'Every deadline, and how far it slipped', line: 'Promised dates against actual or expected openings.', Body: Delays },
  { id: 'corridors', title: 'Every corridor on record', line: 'Length, stations, status and source for each line.', Body: Corridors },
  { id: 'timeline', title: 'Openings over time', line: 'Kilometres opened, by date, in both cities.', Body: Timeline },
  { id: 'sources', title: 'Sources and method', line: 'Where every number comes from, and the rules we follow.', Body: Sources },
];

function Panel({ panel, open, onToggle }) {
  const bodyRef = useRef(null);
  useEffect(() => (open ? sideReveal(bodyRef.current, { distance: 0.18 }) : undefined), [open]);
  const { Body } = panel;
  return (
    <li className="card overflow-hidden" data-reveal>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`panel-${panel.id}`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
        >
          <span>
            <span className="block text-lg font-extrabold tracking-tight text-ink sm:text-xl">{panel.title}</span>
            <span className="mt-1 block text-sm text-ink-body">{panel.line}</span>
          </span>
          <span className={`hud-pill flex h-9 w-9 shrink-0 items-center justify-center text-lg font-bold text-ink transition-transform duration-300 ${open ? 'rotate-45' : ''}`} aria-hidden="true">
            +
          </span>
        </button>
      </h3>
      {open && (
        <div id={`panel-${panel.id}`} ref={bodyRef} className="border-t border-line">
          <Suspense fallback={<p className="p-8 text-sm text-muted">Loading the chart…</p>}>
            <Body />
          </Suspense>
        </div>
      )}
    </li>
  );
}

/* Everything behind the story: the full tables, charts and sources, one panel at a time. */
export default function DataRoom() {
  const [open, setOpen] = useState(null);
  const listRef = useRef(null);
  useEffect(() => sideReveal(listRef.current), []);

  return (
    <section id="data-room" aria-labelledby="data-room-title" className="relative overflow-x-clip px-4 py-24 sm:px-6 sm:py-32">
      <div className="mx-auto max-w-5xl">
        <p className="font-fig text-xs font-bold tracking-[0.25em] text-ink-body">APPENDIX</p>
        <h2 id="data-room-title" className="mt-3 text-[clamp(2.25rem,5vw,4rem)] font-extrabold leading-[1.02] tracking-tight text-ink">
          <SplitWords text="The data room." />
        </h2>
        <p className="mt-3 max-w-2xl text-base text-ink-body">
          The ride shows eight numbers. These are the hundreds behind them, each with a source and a scrape date. Nothing is estimated; a missing figure says “Not yet announced”.
        </p>
        <ul ref={listRef} className="mt-10 space-y-3">
          {PANELS.map((p) => (
            <Panel key={p.id} panel={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />
          ))}
        </ul>
      </div>
    </section>
  );
}
