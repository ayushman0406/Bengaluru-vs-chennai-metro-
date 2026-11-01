import { CITIES, COMBINED, SCORE, UPDATED_LABEL } from '../data/overview.js';
import { rupees } from '../lib/format.js';
import SplitWords from '../components/SplitWords.jsx';
import ModelCredit from '../components/ModelCredit.jsx';
import { useEffect, useRef } from 'react';
import { sideReveal } from '../lib/sideReveal.js';
import { scrollToElement } from '../lib/smoothScroll.js';

/* The end of the ride: the train pulls into the terminus behind this section. */
export default function Finale() {
  const statsRef = useRef(null);
  useEffect(() => sideReveal(statsRef.current), []);
  const stats = [
    { value: `${SCORE.blr}–${SCORE.maa}`, label: `Final score, ${CITIES.BLR.name} first`, tone: 'text-ink' },
    { value: `${COMBINED.yearsLate} yrs`, label: 'Combined lateness, both cities', tone: 'text-late' },
    { value: rupees(COMBINED.overrunCr), label: 'Combined overrun on revised phases', tone: 'text-over' },
  ];

  return (
    <section id="terminus" aria-labelledby="terminus-heading" className="relative flex min-h-[100svh] flex-col overflow-x-clip px-4 pb-10 pt-24 sm:px-6">
      <div className="mx-auto w-full max-w-5xl text-center">
        <p className="hud-pill inline-flex items-center gap-2 px-4 py-1 font-fig text-xs font-bold tracking-wider text-ink">
          <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
          TERMINUS · ALL CHANGE
        </p>
        <h2 id="terminus-heading" className="mt-4 text-[clamp(2.5rem,7vw,5.5rem)] font-extrabold leading-[0.95] tracking-tight text-ink">
          <SplitWords text="End of the line. Neither city has arrived." />
        </h2>
        <div ref={statsRef} className="mx-auto mt-8 grid max-w-4xl gap-3 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="card px-4 py-4">
              <p className={`font-fig text-2xl font-extrabold sm:text-3xl ${s.tone}`}>{s.value}</p>
              <p className="mt-1 text-xs font-medium text-ink-body">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto flex flex-col items-center gap-3 pt-[34svh] text-center">
        <button
          type="button"
          onClick={() => scrollToElement(document.getElementById('scorecard'))}
          className="btn-tactile hud-pill px-5 py-2 text-sm font-bold text-ink hover:border-line-strong"
        >
          Ride again ↑
        </button>
        <p className="text-[11px] text-muted">Figures as of {UPDATED_LABEL}. Every number is sourced in the Sources section.</p>
        <ModelCredit className="text-[11px] text-muted" />
      </div>
    </section>
  );
}
