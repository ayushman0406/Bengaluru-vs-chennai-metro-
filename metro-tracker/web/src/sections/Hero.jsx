import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { CITIES, COMBINED, SCORE, UPDATED_LABEL } from '../data/overview.js';
import { rupees } from '../lib/format.js';
import SplitWords from '../components/SplitWords.jsx';
import ModelCredit from '../components/ModelCredit.jsx';

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };

/* One city's side of the scoreboard. The digit itself never animates: it is the
   real score from first paint. Everything around it slides in from its side. */
function Side({ code, score, align }) {
  const c = CITIES[code];
  const right = align === 'right';
  return (
    <div className={`flex flex-col ${right ? 'items-end text-right' : 'items-start text-left'}`}>
      <p data-hero-side={right ? 1 : -1} className="text-xs font-bold uppercase tracking-[0.3em]" style={{ color: ACCENT[code] }}>
        {c.name}
      </p>
      <p className="font-fig text-[clamp(5rem,13vw,11rem)] font-extrabold leading-[0.9] tracking-tighter" style={{ color: ACCENT[code] }}>
        {score}
      </p>
      <p data-hero-side={right ? 1 : -1} className="text-sm font-semibold text-ink-body">
        rounds won · {c.system}
      </p>
    </div>
  );
}

export default function Hero() {
  const rootRef = useRef(null);

  // The two cities glide in from opposite edges as the train pulls in between them.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-hero-side]', { x: (i, el) => Number(el.dataset.heroSide) * 220, opacity: 0 }, { x: 0, opacity: 1, duration: 1.8, ease: 'expo.out', stagger: 0.15, delay: 1.2 });
      gsap.fromTo('[data-hero-fade]', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', stagger: 0.2, delay: 2.6 });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <header ref={rootRef} id="scorecard" className="relative flex min-h-[100svh] flex-col px-4 pb-8 pt-24 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-5xl text-center">
        <p data-hero-fade className="hud-pill inline-flex items-center gap-2 px-4 py-1 text-xs font-semibold text-ink-body">
          <span className="h-2 w-2 rounded-full bg-ink" aria-hidden="true" />
          Civic transit audit · {UPDATED_LABEL}
        </p>
        <h1 className="mt-5 text-[clamp(1.9rem,4.2vw,3.6rem)] font-extrabold leading-[1.02] tracking-tight text-ink">
          <SplitWords text="Bengaluru builds more. Chennai stays closer to plan." onScroll={false} delay={0.4} />
        </h1>
      </div>

      {/* The scoreboard flanks the train: Bengaluru on the left, Chennai on the right. */}
      <div data-hero-board className="mx-auto mt-8 grid w-full max-w-7xl flex-1 grid-cols-2 items-center gap-4" aria-label={`Score: Bengaluru ${SCORE.blr}, Chennai ${SCORE.maa}, after ${SCORE.rounds} rounds`}>
        <Side code="BLR" score={SCORE.blr} />
        <Side code="MAA" score={SCORE.maa} align="right" />
      </div>

      <div className="mx-auto mt-6 max-w-2xl text-center">
        <p data-hero-fade className="hud-pill rounded-2xl px-5 py-3 text-sm leading-relaxed text-ink-body sm:text-base">
          Eight promises measured. Neither city is on time: together they are{' '}
          <strong className="font-fig font-bold text-late">{COMBINED.yearsLate} years late</strong> and{' '}
          <strong className="font-fig font-bold text-over">{rupees(COMBINED.overrunCr)} over budget</strong>.
        </p>
        <a data-hero-fade href="#chapter-scale" className="hud-pill mt-5 inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-ink hover:border-line-strong">
          Scroll to ride <span aria-hidden="true">↓</span>
        </a>
        <ModelCredit className="mt-4 text-[11px] text-muted" />
      </div>
    </header>
  );
}
