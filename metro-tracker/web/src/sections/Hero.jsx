import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import SplitWords from '../components/SplitWords.jsx';
import { CITIES, COMBINED, ROUNDS, SCORE, UPDATED_LABEL } from '../data/overview.js';
import { fig, rupees } from '../lib/format.js';

const leaderCode = SCORE.blr === SCORE.maa ? null : SCORE.blr > SCORE.maa ? 'BLR' : 'MAA';
const SCORE_LINE = leaderCode
  ? `${CITIES[leaderCode].name} leads ${Math.max(SCORE.blr, SCORE.maa)}–${Math.min(SCORE.blr, SCORE.maa)} across ${SCORE.rounds} scored rounds`
  : `Level at ${SCORE.blr}–${SCORE.maa} across ${SCORE.rounds} scored rounds`;

function wins(code) {
  return ROUNDS.filter((r) => r.winner === code).length;
}

function roundValue(id, code) {
  const r = ROUNDS.find((x) => x.id === id);
  return fig(r?.[code.toLowerCase()]?.label);
}

function CityCard({ code, align }) {
  const c = CITIES[code];
  const accent = code === 'BLR' ? 'var(--blr)' : 'var(--maa)';
  const right = align === 'right';
  const rows = [
    { label: 'Network in service', value: `${fig(c.openKm)} km` },
    { label: 'Stations in service', value: fig(c.stations) },
    { label: 'Sanctioned network open', value: roundValue('delivered', code) },
    { label: 'Cost overrun', value: c.overrunPct == null ? fig(null) : `${c.overrunPct.toFixed(1)}% · ${rupees(c.overrunCr)}` },
    { label: 'Combined lateness', value: c.yearsLate == null ? fig(null) : `${c.yearsLate.toFixed(1)} yrs` },
  ];

  return (
    <article className={`card p-5 sm:p-6 ${right ? 'lg:text-right' : ''}`}>
      <span
        className={`absolute top-5 bottom-5 w-[3px] rounded-full ${right ? 'right-0' : 'left-0'}`}
        style={{ background: accent }}
        aria-hidden="true"
      />
      <header className={`flex items-baseline justify-between gap-3 border-b border-line pb-3 ${right ? 'lg:flex-row-reverse' : ''}`}>
        <div>
          <p className="kicker" style={{ color: accent }}>
            {c.agency} · {c.system}
          </p>
          <h2 className="font-display mt-1 text-[1.75rem] font-semibold leading-none text-ink">{c.name}</h2>
        </div>
        <p className="font-fig shrink-0 whitespace-nowrap text-sm text-ink-body">
          <span className="text-lg text-ink">{wins(code)}</span> won
        </p>
      </header>
      <dl className="mt-3 divide-y divide-line">
        {rows.map((r) => (
          <div key={r.label} className={`flex items-baseline justify-between gap-4 py-2 ${right ? 'lg:flex-row-reverse' : ''}`}>
            <dt className="text-[13px] text-muted">{r.label}</dt>
            <dd className="font-fig text-[15px] text-ink">{r.value}</dd>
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

  // Intro: supporting copy and cards settle in while the train arrives.
  // The score itself is never animated; it is the real number from first paint.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('[data-intro]', { y: 18, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.35 });
      gsap.from('[data-intro-card="left"]', { x: -28, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 1.1 });
      gsap.from('[data-intro-card="right"]', { x: 28, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 1.2 });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <header ref={rootRef} id="scorecard" className="relative flex min-h-[100svh] flex-col px-4 pb-10 pt-24 sm:px-6 lg:px-8">
      <div className="text-halo mx-auto flex w-full max-w-7xl flex-col items-center text-center">
        <p data-intro className="kicker">Civic transit audit · Updated {UPDATED_LABEL}</p>
        <h1 className="font-display mt-4 max-w-4xl text-[clamp(2.25rem,5vw,4.25rem)] font-semibold leading-[1.04] text-ink">
          <SplitWords text="Bengaluru builds more. Chennai stays closer to plan." onScroll={false} delay={0.15} />
        </h1>

        {/* Clear space for the train on phones, where nothing flanks it. */}
        <div className="h-[24svh] lg:hidden" aria-hidden="true" />

        <div className="mt-6 flex items-center gap-5 sm:gap-8" aria-label={SCORE_LINE}>
          <span className="flex flex-col items-center">
            <span className="font-fig text-[clamp(4rem,11vw,8rem)] leading-none text-blr">{SCORE.blr}</span>
            <span className="kicker mt-1">Bengaluru</span>
          </span>
          <span className="font-display text-2xl italic text-muted sm:text-3xl">vs</span>
          <span className="flex flex-col items-center">
            <span className="font-fig text-[clamp(4rem,11vw,8rem)] leading-none text-maa">{SCORE.maa}</span>
            <span className="kicker mt-1">Chennai</span>
          </span>
        </div>
        <p data-intro className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-body">
          {SCORE_LINE}. Neither city is on time: between them they are{' '}
          <strong className="font-fig font-medium text-late">{COMBINED.yearsLate} years late</strong> and{' '}
          <strong className="font-fig font-medium text-over">{rupees(COMBINED.overrunCr)} over budget</strong> on phases
          with a published revised cost.
        </p>
      </div>

      <div className="mx-auto my-8 grid w-full max-w-7xl grid-cols-1 items-center gap-4 md:grid-cols-2 lg:my-auto lg:grid-cols-[minmax(0,340px)_1fr_minmax(0,340px)] lg:gap-6">
        <div data-intro-card="left">
          <CityCard code="BLR" />
        </div>
        <div className="hidden lg:block" aria-hidden="true" />
        <div data-intro-card="right">
          <CityCard code="MAA" align="right" />
        </div>
      </div>

      <section data-intro aria-labelledby="rounds-heading" className="card mx-auto w-full max-w-7xl p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 id="rounds-heading" className="kicker">
            The {SCORE.rounds} scored rounds
          </h2>
          <a href="#central-journey" className="text-[13px] font-medium text-blr hover:underline">
            Read the three battles ↓
          </a>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {ROUNDS.map((r, idx) => {
            const selected = activeRoundId === r.id;
            const accent = r.winner === 'BLR' ? 'var(--blr)' : 'var(--maa)';
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={selected}
                aria-controls="round-detail"
                onClick={() => setActiveRoundId(selected ? null : r.id)}
                className={`btn-tactile rounded-lg border p-2 text-left ${
                  selected ? 'border-ink bg-ink text-page' : 'border-line bg-panel-elevated text-ink hover:border-line-strong'
                }`}
              >
                <span className="flex items-center justify-between font-fig text-[10px]">
                  <span className={selected ? 'opacity-70' : 'text-muted'}>R{String(idx + 1).padStart(2, '0')}</span>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} aria-hidden="true" />
                    {r.winner}
                  </span>
                </span>
                <span className="mt-1 block text-[12px] font-medium leading-snug line-clamp-2">{r.name}</span>
              </button>
            );
          })}
        </div>

        <div id="round-detail" aria-live="polite">
          {active && (
            <div key={active.id} className="swap-in mt-3 rounded-lg border border-line bg-panel-elevated p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-ink">{active.name}</p>
                <p className="text-[13px] text-ink-body">
                  {CITIES[active.winner].name} leads ·{' '}
                  <span className="text-muted">{active.direction === 'more' ? 'higher wins' : 'lower wins'}</span>
                </p>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-body">{active.note}</p>
              <div className="mt-2 flex justify-between font-fig text-[13px]">
                <span className="text-blr">Bengaluru {fig(active.blr?.label)}</span>
                <span className="text-maa">Chennai {fig(active.maa?.label)}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      <p className="mx-auto mt-3 max-w-7xl text-center text-[11px] text-muted">
        Illustrative 3D model. Not a BMRCL or CMRL train.
      </p>
    </header>
  );
}
