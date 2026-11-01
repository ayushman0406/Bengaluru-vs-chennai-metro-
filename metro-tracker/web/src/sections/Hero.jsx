import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CITIES, COMBINED, ROUNDS, SCORE, UPDATED_LABEL } from '../data/overview.js';
import { fig, rupees } from '../lib/format.js';
import SplitWords from '../components/SplitWords.jsx';
import ModelCredit from '../components/ModelCredit.jsx';

const leaderCode = SCORE.blr === SCORE.maa ? null : SCORE.blr > SCORE.maa ? 'BLR' : 'MAA';
const LEAD = Math.abs(SCORE.blr - SCORE.maa);
const SCORE_LINE = leaderCode
  ? `${CITIES[leaderCode].name} leads by ${LEAD} round${LEAD === 1 ? '' : 's'} · ${SCORE.rounds} rounds scored`
  : `Level after ${SCORE.rounds} rounds`;

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };

function wins(code) {
  return ROUNDS.filter((r) => r.winner === code).length;
}

function roundValue(id, code) {
  const r = ROUNDS.find((x) => x.id === id);
  return fig(r?.[code.toLowerCase()]?.label);
}

function CityCard({ code, align }) {
  const c = CITIES[code];
  const right = align === 'right';
  const rows = [
    { label: 'Network in service', value: `${fig(c.openKm)} km` },
    { label: 'Stations in service', value: fig(c.stations) },
    { label: 'Sanctioned network open', value: roundValue('delivered', code) },
    { label: 'Cost overrun', value: c.overrunPct == null ? fig(null) : `+${c.overrunPct.toFixed(1)}%`, tone: 'over' },
    { label: 'Combined lateness', value: c.yearsLate == null ? fig(null) : `${c.yearsLate.toFixed(1)} yrs`, tone: 'late' },
  ];

  return (
    <article className="card overflow-hidden p-5 sm:p-6">
      <span className={`absolute inset-y-0 w-1.5 ${right ? 'right-0' : 'left-0'}`} style={{ background: ACCENT[code] }} aria-hidden="true" />
      <header className={`flex items-center justify-between gap-3 border-b border-line pb-3 ${right ? 'flex-row-reverse text-right' : ''}`}>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: ACCENT[code] }}>
            {c.agency} · {c.system}
          </p>
          <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink">{c.name}</h2>
        </div>
        <span
          className="shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold"
          style={{ color: ACCENT[code], borderColor: `color-mix(in srgb, ${ACCENT[code]} 35%, transparent)`, background: `color-mix(in srgb, ${ACCENT[code]} 12%, transparent)` }}
        >
          {wins(code)} wins
        </span>
      </header>
      <dl className="mt-4 space-y-2">
        {rows.map((r) => (
          <div key={r.label} className={`glass-row flex items-center justify-between gap-4 px-3 py-2 ${right ? 'flex-row-reverse' : ''}`}>
            <dt className="text-xs font-medium text-ink-body">{r.label}</dt>
            <dd className={`font-fig text-[15px] font-bold ${r.tone === 'over' ? 'text-over' : r.tone === 'late' ? 'text-late' : 'text-ink'}`}>{r.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export default function Hero() {
  const [activeRoundId, setActiveRoundId] = useState(null);
  const active = ROUNDS.find((r) => r.id === activeRoundId);
  const rootRef = useRef(null);

  // Intro: cards glide in from the platform edges as the train pulls in.
  // The score is never animated; it is the real number from first paint.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context(() => {
      const settle = { x: 0, opacity: 1, ease: 'power3.out' };
      gsap.fromTo('[data-intro]', { x: (i) => (i % 2 ? 1 : -1) * 120, opacity: 0 }, { ...settle, duration: 1, stagger: 0.08, delay: 0.3 });
      gsap.fromTo('[data-round]', { x: (i) => (i < 4 ? -1 : 1) * 140, opacity: 0 }, { ...settle, duration: 0.9, stagger: { each: 0.05, from: 'edges' }, delay: 1.8 });
      gsap.fromTo('[data-intro-card="left"]', { x: -160, opacity: 0 }, { ...settle, duration: 1.2, delay: 1.4 });
      gsap.fromTo('[data-intro-card="right"]', { x: 160, opacity: 0 }, { ...settle, duration: 1.2, delay: 1.5 });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <header ref={rootRef} id="scorecard" className="relative flex min-h-[100svh] flex-col px-4 pb-8 pt-20 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center text-center">
        <p data-intro className="hud-pill inline-flex items-center gap-2 px-4 py-1 text-xs font-semibold text-ink-body">
          <span className="h-2 w-2 rounded-full bg-ink" aria-hidden="true" />
          Civic transit audit · {UPDATED_LABEL}
        </p>

        <div className="mt-3 flex items-center justify-center gap-4 font-fig text-6xl font-extrabold tracking-tight sm:gap-6 md:text-7xl lg:text-8xl" aria-label={`Bengaluru ${SCORE.blr}, Chennai ${SCORE.maa}`}>
          <span className="text-blr">{SCORE.blr}</span>
          <span className="text-3xl font-light text-muted sm:text-4xl">vs</span>
          <span className="text-maa">{SCORE.maa}</span>
        </div>
        <p data-intro className="mt-1 text-xs font-bold uppercase tracking-wide text-ink sm:text-sm">
          {SCORE_LINE}
        </p>
        <h1 className="mt-3 max-w-3xl text-[clamp(1.6rem,3.4vw,2.75rem)] font-extrabold leading-[1.05] tracking-tight text-ink">
          <SplitWords text="Bengaluru builds more. Chennai stays closer to plan." onScroll={false} delay={0.2} />
        </h1>
        <p data-intro className="mt-3 max-w-xl text-sm leading-relaxed text-ink-body">
          Neither city is on time: between them they are{' '}
          <strong className="font-fig font-bold text-late">{COMBINED.yearsLate} years late</strong> and{' '}
          <strong className="font-fig font-bold text-over">{rupees(COMBINED.overrunCr)} over budget</strong> on phases with a
          published revised cost.
        </p>
      </div>

      {/* Clear space for the train on phones, where nothing flanks it. */}
      <div className="h-[26svh] lg:hidden" aria-hidden="true" />

      <div className="mx-auto my-6 grid w-full max-w-7xl grid-cols-1 items-center gap-4 md:grid-cols-2 lg:my-auto lg:grid-cols-[minmax(0,340px)_1fr_minmax(0,340px)] lg:gap-6">
        <div data-intro-card="left" data-hero-card>
          <CityCard code="BLR" />
        </div>
        <div className="hidden lg:block" aria-hidden="true" />
        <div data-intro-card="right" data-hero-card>
          <CityCard code="MAA" align="right" />
        </div>
      </div>

      <section data-intro aria-labelledby="rounds-heading" className="card mx-auto w-full max-w-7xl p-3 sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 id="rounds-heading" className="text-[11px] font-bold uppercase tracking-wider text-ink-body">
            The {SCORE.rounds} scored rounds · select to inspect
          </h2>
          <a href="#central-journey" className="flex items-center gap-1.5 text-xs font-bold text-blr hover:underline">
            Scroll to depart <span aria-hidden="true">↓</span>
          </a>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {ROUNDS.map((r, idx) => {
            const selected = activeRoundId === r.id;
            return (
              <button
                key={r.id}
                type="button"
                data-round
                aria-pressed={selected}
                aria-controls="round-detail"
                onClick={() => setActiveRoundId(selected ? null : r.id)}
                className={`btn-tactile rounded-xl border p-2 text-left ${
                  selected ? 'border-ink bg-ink text-page shadow-md' : 'glass-row text-ink hover:border-line-strong'
                }`}
              >
                <span className="mb-0.5 flex items-center justify-between text-[9px] font-bold uppercase tracking-wider">
                  <span className={selected ? 'opacity-60' : 'text-muted'}>R{String(idx + 1).padStart(2, '0')}</span>
                  <span className="rounded px-1 font-extrabold text-on-accent" style={{ background: ACCENT[r.winner] }}>
                    {r.winner}
                  </span>
                </span>
                <span className="block text-[11px] font-bold leading-snug line-clamp-2">{r.name}</span>
              </button>
            );
          })}
        </div>

        <div id="round-detail" aria-live="polite">
          {active && (
            <div key={active.id} className="swap-in glass-row mt-3 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                <p className="text-xs font-bold text-ink">{active.name}</p>
                <p className="rounded px-2 py-0.5 text-xs font-bold text-on-accent" style={{ background: ACCENT[active.winner] }}>
                  {CITIES[active.winner].name} leads · {active.direction === 'more' ? 'higher wins' : 'lower wins'}
                </p>
              </div>
              <p className="mt-2 text-xs font-medium text-ink-body">{active.note}</p>
              <div className="mt-2 flex justify-between font-fig text-xs font-bold">
                <span className="text-blr">Bengaluru {fig(active.blr?.label)}</span>
                <span className="text-maa">Chennai {fig(active.maa?.label)}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      <ModelCredit className="mx-auto mt-3 max-w-7xl text-center text-[11px] text-muted" />
    </header>
  );
}
