import { useState } from 'react';
import { CITIES, NEXT_ROUND, ROUNDS, SCORE } from '../data/overview.js';
import { Badge, Reveal, SectionHeader } from '../components/ui.jsx';
import { useInView } from '../lib/hooks.js';
import { useMouseGlow } from '../lib/useMouseGlow.js';

function DuelBar({ round }) {
  const [ref, inView] = useInView();
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);

  const max = Math.max(round.blr.value, round.maa.value, 0.0001);
  const blrW = (round.blr.value / max) * 100;
  const maaW = (round.maa.value / max) * 100;
  const blrWin = round.winner === 'BLR';
  const maaWin = round.winner === 'MAA';

  // Compute lead delta
  const delta = Math.abs(round.blr.value - round.maa.value);
  let deltaText = '';
  if (round.id === 'network') deltaText = `+${delta.toFixed(1)} km lead`;
  else if (round.id === 'stations') deltaText = `+${Math.round(delta)} stations lead`;
  else if (round.id === 'opened24') deltaText = `+${delta.toFixed(1)} km lead`;
  else if (round.id === 'delivered') deltaText = `+${delta.toFixed(1)}% higher delivery`;
  else if (round.id === 'costPerKm') deltaText = `₹${Math.round(delta)} cr/km cheaper`;
  else if (round.id === 'overrun') deltaText = `${delta.toFixed(1)}% lower overrun`;
  else if (round.id === 'avgDelay') deltaText = `${delta.toFixed(1)} yr less delay`;
  else if (round.id === 'worstDelay') deltaText = `${delta.toFixed(1)} yr less slip`;
  else deltaText = `+${delta.toFixed(1)} lead`;

  return (
    <div
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`group transition-all duration-200 ${
        expanded
          ? 'bg-slate-50'
          : hovered
          ? 'bg-slate-50/80 shadow-xs'
          : 'hover:bg-slate-50/50'
      }`}
    >
      <div className="p-4 sm:p-5">
        {/* Metric Name & Winner Tag */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full transition-transform duration-300 ${
                hovered ? 'scale-125' : ''
              }`}
              style={{
                background: blrWin ? 'var(--blr)' : 'var(--maa)',
              }}
            />
            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              {round.name}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {round.direction === 'more' ? 'Higher wins' : 'Lower wins'}
            </span>
            <span
              className="font-bold text-xs flex items-center gap-1.5"
              style={{ color: blrWin ? 'var(--blr)' : 'var(--maa)' }}
            >
              <span>{blrWin ? '✓ Bengaluru' : '✓ Chennai'}</span>
              {hovered && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white transition-all animate-in fade-in zoom-in-95 duration-150"
                  style={{
                    background: blrWin ? 'var(--blr)' : 'var(--maa)',
                  }}
                >
                  {deltaText}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* The Bilateral Diverging Duel Bars */}
        <div className="grid grid-cols-[5.5rem_1fr_5.5rem] sm:grid-cols-[7.5rem_1fr_7.5rem] items-center gap-2.5 sm:gap-4">
          {/* Bengaluru Value */}
          <div className="text-right">
            <span
              className={`font-fig text-sm sm:text-base font-bold tracking-tight transition-all duration-200 ${
                blrWin
                  ? 'text-blue-700'
                  : 'text-slate-400'
              }`}
            >
              {round.blr.label}
            </span>
          </div>

          {/* Centerline Diverging Track */}
          <div
            className={`flex items-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
              hovered ? 'h-6 sm:h-7.5' : 'h-5 sm:h-6'
            }`}
          >
            {/* Left Bar (Bengaluru) */}
            <div className="flex h-full flex-1 justify-end overflow-hidden rounded-l-md bg-slate-100 border-y border-l border-slate-200">
              <div
                className={`duel-bar h-full rounded-l-xs ${inView ? 'in' : ''}`}
                style={{
                  width: `${blrW}%`,
                  background: blrWin
                    ? `linear-gradient(90deg, #1D4ED8 0%, #3B82F6 100%)`
                    : CITIES.BLR.fill,
                  transformOrigin: 'right center',
                  opacity: blrWin ? 1 : hovered ? 0.2 : 0.35,
                }}
              />
            </div>

            {/* Precision Zero Axis */}
            <div className="relative h-7 sm:h-8 w-0.5 bg-slate-400 z-10">
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-slate-700" />
            </div>

            {/* Right Bar (Chennai) */}
            <div className="flex h-full flex-1 overflow-hidden rounded-r-md bg-slate-100 border-y border-r border-slate-200">
              <div
                className={`duel-bar h-full rounded-r-xs ${inView ? 'in' : ''}`}
                style={{
                  width: `${maaW}%`,
                  background: maaWin
                    ? `linear-gradient(90deg, #C2410C 0%, #EA580C 100%)`
                    : CITIES.MAA.fill,
                  transformOrigin: 'left center',
                  opacity: maaWin ? 1 : hovered ? 0.2 : 0.35,
                }}
              />
            </div>
          </div>

          {/* Chennai Value */}
          <div className="text-left">
            <span
              className={`font-fig text-sm sm:text-base font-bold tracking-tight transition-all duration-200 ${
                maaWin
                  ? 'text-orange-700'
                  : 'text-slate-400'
              }`}
            >
              {round.maa.label}
            </span>
          </div>
        </div>

        {/* Note & Rationale */}
        <div className="mt-3 flex items-start justify-between gap-4 text-xs text-slate-500">
          <p className="leading-relaxed max-w-2xl">{round.note}</p>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="btn-tactile shrink-0 text-[11px] font-semibold text-blue-600 hover:text-blue-800 underline-offset-2 hover:underline cursor-pointer"
          >
            {expanded ? 'Hide detail' : 'Why this matters'}
          </button>
        </div>

        {/* Expanded Civic Context Drawer */}
        {expanded && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 animate-in fade-in duration-200 shadow-sm">
            <div className="grid grid-cols-2 gap-4 text-[12px]">
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-2.5">
                <span className="font-bold text-blue-800">Bengaluru Record:</span>{' '}
                {round.blr.label} ({round.direction === 'more' ? 'Higher delivery' : 'Lower overrun'})
              </div>
              <div className="rounded-lg bg-orange-50 border border-orange-200 p-2.5">
                <span className="font-bold text-orange-800">Chennai Record:</span>{' '}
                {round.maa.label} ({round.direction === 'more' ? 'Higher delivery' : 'Lower overrun'})
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Verified directly against audited annual reports, Parliamentary replies, and ministry sanction orders.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreCard({ code, score, tone, kicker, title, note }) {
  const { ref, onMouseMove } = useMouseGlow();
  const isBLR = code === 'BLR';

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card p-5 sm:p-6 rounded-2xl border transition-all duration-300 ${
        isBLR
          ? 'bg-blue-50/40 border-blue-200 hover:border-blue-400 hover:shadow-md'
          : 'bg-orange-50/40 border-orange-200 hover:border-orange-400 hover:shadow-md'
      }`}
    >
      <span className={`kicker text-[11px] font-bold ${isBLR ? 'text-blue-700' : 'text-orange-700'}`}>
        {kicker}
      </span>
      <p
        className={`font-fig mt-2 text-6xl sm:text-7xl font-extrabold tracking-tight ${
          isBLR ? 'text-blue-600' : 'text-orange-600'
        }`}
      >
        {score}
      </p>
      <div className="mt-3">
        <Badge tone={tone}>{title}</Badge>
      </div>
      <p className="mt-2.5 text-xs text-slate-500 font-medium">{note}</p>
    </div>
  );
}

function NextRoundCard({ code }) {
  const { ref, onMouseMove } = useMouseGlow();
  const isBLR = code === 'BLR';
  const city = CITIES[code];

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card hairline-card p-6 bg-white border border-slate-200 rounded-2xl transition-all duration-300 ${
        isBLR
          ? 'hover:border-blue-300 hover:shadow-md'
          : 'hover:border-orange-300 hover:shadow-md'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className="h-3 w-3 rounded-full"
          style={{ background: isBLR ? 'var(--blr)' : 'var(--maa)' }}
        />
        <h4 className="text-base font-bold text-slate-900">
          How {city.name} wins the next round
        </h4>
      </div>
      <ul className="mt-4 space-y-3 text-sm text-slate-700">
        {NEXT_ROUND[code].map((t) => (
          <li
            key={t}
            className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed border-l-3"
            style={{ borderLeftColor: isBLR ? 'var(--blr)' : 'var(--maa)' }}
          >
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Duel() {
  const [filter, setFilter] = useState('all');

  const filteredRounds = ROUNDS.filter((r) => {
    if (filter === 'scale') return ['network', 'stations', 'opened24', 'delivered'].includes(r.id);
    if (filter === 'discipline') return ['avgDelay', 'worstDelay', 'costPerKm', 'overrun'].includes(r.id);
    return true;
  });

  return (
    <section id="duel" className="px-4 py-24 sm:px-6 bg-white">
      <SectionHeader
        kicker="The 8-Round Duel"
        title="The Head-to-Head Scorecard"
        lede="Eight rounds, each decided strictly by published government records. One point per round, half each for a genuine tie. Win a round by delivering more track, opening on schedule, or losing less public funds."
      />

      {/* Monumental Scoreboard Arena */}
      <div className="mx-auto mt-12 max-w-5xl">
        <div className="hairline-card bg-white border border-slate-200 rounded-2xl overflow-hidden p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center text-center">
            {/* Bengaluru Score */}
            <ScoreCard
              code="BLR"
              score={SCORE.blr}
              tone="blr"
              kicker="Bengaluru · BMRCL"
              title="Leading 5–3"
              note="Sweeps all 4 scale & delivery rounds"
            />

            {/* Draw / Balance Indicator */}
            <div className="flex flex-col items-center justify-center p-2">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                The Split Reality
              </span>
              <p className="mt-2 font-display text-2xl font-normal text-slate-900">
                Scale vs Discipline
              </p>
              <p className="mt-2 text-xs text-slate-500 max-w-xs leading-relaxed">
                Neither city is truly ahead: Bengaluru builds faster, but Chennai bleeds far less capital.
              </p>
              <span className="mt-3 inline-block rounded-full bg-slate-100 border border-slate-200 px-3 py-1 font-fig text-xs font-semibold text-slate-700">
                {SCORE.rounds} Rounds Scored · {SCORE.draws} Ties
              </span>
            </div>

            {/* Chennai Score */}
            <ScoreCard
              code="MAA"
              score={SCORE.maa}
              tone="maa"
              kicker="Chennai · CMRL"
              title="3 Rounds Won"
              note="Takes 3 of 4 discipline rounds"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mx-auto mt-10 max-w-5xl flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-1">
          {[
            { id: 'all', label: 'All 8 Rounds' },
            { id: 'scale', label: 'Scale & Delivery (BLR 4–0)' },
            { id: 'discipline', label: 'Budget & Discipline (MAA 3–1)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`btn-tactile rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--blr)]" />
            Bengaluru wins
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--maa)]" />
            Chennai wins
          </span>
        </div>
      </div>

      {/* Scorecard Table / Bar Stack */}
      <div className="mx-auto mt-4 max-w-5xl divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filteredRounds.map((r, i) => (
          <Reveal key={r.id} delay={i * 35}>
            <DuelBar round={r} />
          </Reveal>
        ))}
      </div>

      {/* How to Win the Next Round */}
      <div className="mx-auto mt-14 max-w-5xl">
        <h3 className="font-display text-2xl font-normal text-slate-900">How each city moves the score</h3>
        <p className="mt-1 text-sm text-slate-500">
          Upcoming deadlines and sanction orders that could flip or widen the 5–3 standings.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {['BLR', 'MAA'].map((code) => (
            <NextRoundCard key={code} code={code} />
          ))}
        </div>
      </div>
    </section>
  );
}
