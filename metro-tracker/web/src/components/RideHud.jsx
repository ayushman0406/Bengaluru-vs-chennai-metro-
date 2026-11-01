import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { live } from '../three/live.js';
import { scrollVelocity } from '../lib/smoothScroll.js';
import { useActiveSection } from '../lib/hooks.js';
import { STOPS } from './LineMap.jsx';

/* Showroom-style readout. "Your speed" is how fast the reader is scrolling,
   shown for fun; it is not a figure about either metro. */
export default function RideHud() {
  const active = useActiveSection(STOPS.map((s) => s.id));
  const speedRef = useRef(null);
  const doorsRef = useRef(null);

  useEffect(() => {
    let shown = 0;
    let lastDoors = '';
    const tick = () => {
      const target = Math.min(99, Math.abs(scrollVelocity()) * 2.2);
      shown += (target - shown) * 0.12;
      if (speedRef.current) speedRef.current.textContent = String(Math.round(shown)).padStart(2, '0');
      const d = live.scene?.state.doors ?? 0;
      const label = d > 0.5 ? 'Doors open' : d > 0.02 ? 'Doors closing' : 'Doors closed';
      if (label !== lastDoors && doorsRef.current) {
        doorsRef.current.textContent = label;
        lastDoors = label;
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  const stop = STOPS.find((s) => s.id === active) || STOPS[0];
  const atStation = active === 'scorecard' || active === 'terminus';

  return (
    <div
      className="hud-pill pointer-events-none fixed right-4 top-16 z-40 hidden items-center gap-3 px-4 py-1.5 font-fig text-[11px] font-bold tracking-wider text-ink md:flex sm:right-6"
      aria-hidden="true"
    >
      <span className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${atStation ? 'bg-ok' : 'bg-blr'}`} />
        {atStation ? 'AT' : 'NOW'} · {stop.label.toUpperCase()}
      </span>
      <span className="text-line-strong">|</span>
      <span ref={doorsRef} className="uppercase text-ink-body">Doors closed</span>
      <span className="text-line-strong">|</span>
      <span>
        YOUR SPEED <span ref={speedRef} className="text-blr">00</span> KM/H
      </span>
    </div>
  );
}
