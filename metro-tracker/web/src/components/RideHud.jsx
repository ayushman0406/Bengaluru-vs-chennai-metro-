import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useActiveSection } from '../lib/hooks.js';
import { STOPS } from './LineMap.jsx';
import { PINNED } from '../lib/motion.js';

/* Showroom-style readout: where you are, and the score so far. The tally only
   counts rounds whose winner has already been revealed on screen. */
export default function RideHud() {
  const active = useActiveSection(STOPS.map((s) => s.id));
  const tallyRef = useRef(null);

  useEffect(() => {
    let last = '';
    const pinned = window.matchMedia(PINNED);
    const tick = () => {
      // Pinned stations show their winner a little under halfway through the pin.
      const line = pinned.matches ? -window.innerHeight * 1.5 : window.innerHeight * 0.3;
      let tally = '0-0';
      for (const el of document.querySelectorAll('[data-station-wrap]')) {
        if (el.getBoundingClientRect().top < line) tally = el.dataset.tally;
        else break;
      }
      if (tally !== last && tallyRef.current) {
        const [b, m] = tally.split('-');
        tallyRef.current.querySelector('[data-b]').textContent = b;
        tallyRef.current.querySelector('[data-m]').textContent = m;
        gsap.fromTo(tallyRef.current, { scale: 1.12 }, { scale: 1, duration: 0.5, ease: 'power3.out' });
        last = tally;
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
      <span ref={tallyRef} className="inline-block">
        SCORE SO FAR <span className="text-blr">BLR <span data-b>0</span></span> – <span className="text-maa"><span data-m>0</span> MAA</span>
      </span>
    </div>
  );
}
