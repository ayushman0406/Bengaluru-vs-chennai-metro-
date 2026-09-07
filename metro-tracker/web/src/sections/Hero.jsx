import { useState } from 'react';
import { CITIES, COMBINED, ROUNDS, SCORE, UPDATED_LABEL } from '../data/overview.js';
import AnimatedMetroStage from '../components/AnimatedMetroStage.jsx';

export default function Hero() {
  const [statsRevealed, setStatsRevealed] = useState(false);
  const [activeRoundId, setActiveRoundId] = useState(null);

  return (
    <header id="scorecard" className="relative overflow-hidden pt-20 pb-16 sm:pt-24 sm:pb-20 bg-gradient-to-b from-white via-slate-50 to-white border-b border-slate-200">
      {/* Editorial Watermark Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1.2px, transparent 1.2px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Dateline & Editorial Masthead */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-200 pb-4 text-xs">
          <div className="flex items-center gap-2 tracking-wider uppercase font-semibold text-slate-600">
            <span className="h-2 w-2 rounded-full bg-slate-900" />
            <span>Civic Transit Audit · Bengaluru vs Chennai</span>
          </div>
          <div className="font-fig text-slate-500 font-medium">
            Published Public Record · {UPDATED_LABEL}
          </div>
        </div>

        {/* ============================================================ */}
        {/* THE BIG ANIMATED METRO STAGE (Runs into screen on load) */}
        {/* ============================================================ */}
        <div className="mt-6 mb-8">
          <AnimatedMetroStage onComplete={() => setStatsRevealed(true)} />
        </div>

        {/* ============================================================ */}
        {/* STATS & SCOREBOARD (Smoothly loads up after train arrives) */}
        {/* ============================================================ */}
        <div
          className={`transition-all duration-700 ease-out ${
            statsRevealed
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-6 pointer-events-none'
          }`}
        >
          {/* Title and Editorial Hook */}
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal text-slate-900 tracking-tight leading-[1.08]">
              The Metro Scorecard
            </h1>
            <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              A head-to-head performance audit scoring <strong>Bengaluru (Namma Metro)</strong> against{' '}
              <strong>Chennai Metro</strong> across 8 rounds of delivery and fiscal discipline.
            </p>
          </div>

          {/* THE MAIN SCOREBOARD */}
          <div className="mt-8 rounded-2xl border-2 border-slate-200 bg-white p-6 sm:p-8 md:p-10 shadow-sm relative overflow-hidden">
            {/* Dual-color top highlight bar */}
            <div className="absolute top-0 inset-x-0 h-1.5 flex">
              <div className="w-1/2 bg-[var(--blr)]" />
              <div className="w-1/2 bg-[var(--maa)]" />
            </div>

            {/* Header Row: City Names and Scores */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6 sm:gap-8 pb-8 border-b border-slate-100">
              {/* Bengaluru Column */}
              <div className="flex flex-col md:items-start text-center md:text-left">
                <div className="inline-flex items-center gap-2 self-center md:self-start">
                  <span className="h-3.5 w-3.5 rounded-full bg-[var(--blr)]" />
                  <span className="text-xs font-bold uppercase tracking-widest text-[var(--blr)]">
                    {CITIES.BLR.agency} · {CITIES.BLR.system}
                  </span>
                </div>
                <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Bengaluru
                </h2>
                <p className="mt-1 text-xs text-slate-500 font-medium">
                  Winner: Scale, Station Coverage, and Execution Pace
                </p>

                {/* City Vital Signs */}
                <div className="mt-5 grid grid-cols-2 gap-3 w-full sm:w-auto">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <div className="text-[11px] text-slate-500 font-medium">Track Built</div>
                    <div className="font-fig text-xl font-bold text-slate-900">
                      {CITIES.BLR.openKm} <span className="text-xs font-normal text-slate-500">km</span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                      {CITIES.BLR.stations} active stations
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <div className="text-[11px] text-slate-500 font-medium">Cost Overrun</div>
                    <div className="font-fig text-xl font-bold text-amber-700">
                      +{(CITIES.BLR.overrunPct).toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                      ₹{CITIES.BLR.overrunCr.toLocaleString('en-IN')} cr excess
                    </div>
                  </div>
                </div>
              </div>

              {/* Scoreboard Center Emblem */}
              <div className="flex flex-col items-center justify-center px-4 py-2 text-center">
                <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1">
                  Verified Standings
                </div>
                <div className="flex items-center gap-3 sm:gap-5 font-fig text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight">
                  <span className="text-[var(--blr)]">{SCORE.blr}</span>
                  <span className="text-slate-300 font-light">–</span>
                  <span className="text-[var(--maa)]">{SCORE.maa}</span>
                </div>
                <div className="mt-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Bengaluru Leads by 2 Rounds
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  8 metrics tested · 0 draws
                </div>
              </div>

              {/* Chennai Column */}
              <div className="flex flex-col md:items-end text-center md:text-right">
                <div className="inline-flex items-center gap-2 self-center md:self-end">
                  <span className="text-xs font-bold uppercase tracking-widest text-[var(--maa)]">
                    {CITIES.MAA.agency} · {CITIES.MAA.system}
                  </span>
                  <span className="h-3.5 w-3.5 rounded-full bg-[var(--maa)]" />
                </div>
                <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Chennai
                </h2>
                <p className="mt-1 text-xs text-slate-500 font-medium">
                  Winner: Cost Control, Delay Debt, and Budget Restraint
                </p>

                {/* City Vital Signs */}
                <div className="mt-5 grid grid-cols-2 gap-3 w-full sm:w-auto">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <div className="text-[11px] text-slate-500 font-medium">Track Built</div>
                    <div className="font-fig text-xl font-bold text-slate-900">
                      {CITIES.MAA.openKm} <span className="text-xs font-normal text-slate-500">km</span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                      {CITIES.MAA.stations} active stations
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <div className="text-[11px] text-slate-500 font-medium">Cost Overrun</div>
                    <div className="font-fig text-xl font-bold text-emerald-700">
                      +{(CITIES.MAA.overrunPct).toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                      ₹{CITIES.MAA.overrunCr.toLocaleString('en-IN')} cr excess
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* THE 8 ROUNDS MATCH BREAKDOWN GRID */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Round-by-Round Outcome (Click to Inspect)
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {SCORE.rounds} rounds scored against official disclosures
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {ROUNDS.map((r, idx) => {
                  const isSelected = activeRoundId === r.id;
                  const isBLR = r.winner === 'BLR';

                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRoundId(isSelected ? null : r.id)}
                      className={`text-left rounded-xl p-3 border transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? 'border-slate-800 bg-slate-900 text-white shadow-md'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300 hover:shadow-xs text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider mb-1">
                        <span className={isSelected ? 'text-slate-400' : 'text-slate-500'}>
                          Round 0{idx + 1}
                        </span>
                        <span
                          className="font-extrabold px-1.5 py-0.2 rounded"
                          style={{
                            backgroundColor: isSelected
                              ? isBLR
                                ? '#2563EB'
                                : '#EA580C'
                              : isBLR
                              ? '#DBEAFE'
                              : '#FFEDD5',
                            color: isSelected
                              ? '#FFFFFF'
                              : isBLR
                              ? '#1D4ED8'
                              : '#C2410C',
                          }}
                        >
                          ✓ {r.winner}
                        </span>
                      </div>

                      <div className={`text-xs font-bold line-clamp-1 ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                        {r.name}
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px] font-fig">
                        <span className={isBLR ? 'font-bold text-blue-600 dark:text-blue-400' : isSelected ? 'text-slate-400' : 'text-slate-500'}>
                          {r.blr.label}
                        </span>
                        <span className={isSelected ? 'text-slate-500' : 'text-slate-300'}>vs</span>
                        <span className={!isBLR ? 'font-bold text-orange-600 dark:text-orange-400' : isSelected ? 'text-slate-400' : 'text-slate-500'}>
                          {r.maa.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Round Explanatory Card */}
              {activeRoundId && (() => {
                const r = ROUNDS.find((item) => item.id === activeRoundId);
                if (!r) return null;
                const isBLR = r.winner === 'BLR';
                return (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 transition-all animate-in fade-in duration-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <span className="font-bold text-xs text-slate-800">
                        Detailed Ruling: {r.name}
                      </span>
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded text-white"
                        style={{ background: isBLR ? 'var(--blr)' : 'var(--maa)' }}
                      >
                        Winner: {isBLR ? 'Bengaluru (Namma Metro)' : 'Chennai Metro'}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed font-medium">
                      {r.note}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-4 text-xs font-fig">
                      <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                        <span className="text-slate-500 text-[10px] font-semibold uppercase block">Bengaluru</span>
                        <span className="text-sm font-bold text-blue-700">{r.blr.label}</span>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 border border-slate-200 text-right">
                        <span className="text-slate-500 text-[10px] font-semibold uppercase block">Chennai</span>
                        <span className="text-sm font-bold text-orange-700">{r.maa.label}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Takeaway & Scroll Call-to-Action */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-800">Verdict:</span>
                <span>Bengaluru leads on scale (96.1 km); Chennai leads on fiscal control (+11.2% overrun).</span>
              </div>
              <a
                href="#central-journey"
                className="btn-tactile font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-full border border-blue-200"
              >
                <span>Scroll down to ride with the Metro</span>
                <span className="text-sm">↓</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
