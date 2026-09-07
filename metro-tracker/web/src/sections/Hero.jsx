import { useState } from 'react';
import { CITIES, ROUNDS, SCORE, UPDATED_LABEL } from '../data/overview.js';

export default function Hero({ metroArrived }) {
  const [activeRoundId, setActiveRoundId] = useState(null);

  return (
    <header
      id="scorecard"
      className="relative min-h-[92vh] flex flex-col justify-center pt-24 pb-16 sm:pt-28 sm:pb-20"
    >
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Dateline & Editorial Masthead */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-200/80 bg-white/60 backdrop-blur-md rounded-2xl px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 tracking-wider uppercase font-semibold text-slate-700">
            <span className="h-2 w-2 rounded-full bg-slate-900" />
            <span>Civic Transit Audit · Bengaluru vs Chennai</span>
          </div>
          <div className="font-fig text-slate-500 font-medium">
            Published Public Record · {UPDATED_LABEL}
          </div>
        </div>

        {/* Dynamic Title and Status */}
        <div className="mt-8 text-center max-w-3xl mx-auto">
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal text-slate-900 tracking-tight leading-[1.08] drop-shadow-sm">
            The Metro Scorecard
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-700 leading-relaxed font-normal">
            A head-to-head performance audit scoring <strong>Bengaluru (Namma Metro)</strong> against{' '}
            <strong>Chennai Metro</strong> across 8 rounds of delivery and fiscal discipline.
          </p>
        </div>

        {/* ============================================================ */}
        {/* THE MAIN SCOREBOARD (Floats Directly On Top of the Metro) */}
        {/* ============================================================ */}
        <div
          className={`mt-8 rounded-3xl border-2 border-white/80 bg-white/80 p-6 sm:p-8 md:p-10 shadow-2xl backdrop-blur-xl relative overflow-hidden transition-all duration-700 ${
            metroArrived ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8 pointer-events-none'
          }`}
        >
          {/* Subtle dual-color top highlight bar */}
          <div className="absolute top-0 inset-x-0 h-1.5 flex">
            <div className="w-1/2 bg-[var(--blr)]" />
            <div className="w-1/2 bg-[var(--maa)]" />
          </div>

          {/* Header Row: City Names and Scores */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6 sm:gap-8 pb-8 border-b border-slate-200/60">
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
              <p className="mt-1 text-xs text-slate-600 font-medium">
                Winner: Scale, Station Coverage, and Execution Pace
              </p>

              {/* Fast City Vital Signs */}
              <div className="mt-5 grid grid-cols-2 gap-3 w-full sm:w-auto">
                <div className="rounded-xl border border-white/80 bg-white/80 p-3 shadow-xs">
                  <div className="text-[11px] text-slate-500 font-medium">Track Built</div>
                  <div className="font-fig text-xl font-bold text-slate-900">
                    {CITIES.BLR.openKm} <span className="text-xs font-normal text-slate-500">km</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                    {CITIES.BLR.stations} active stations
                  </div>
                </div>

                <div className="rounded-xl border border-white/80 bg-white/80 p-3 shadow-xs">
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
              <div className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-1">
                Verified Standings
              </div>
              <div className="flex items-center gap-3 sm:gap-5 font-fig text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight">
                <span className="text-[var(--blr)]">{SCORE.blr}</span>
                <span className="text-slate-400 font-light">–</span>
                <span className="text-[var(--maa)]">{SCORE.maa}</span>
              </div>
              <div className="mt-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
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
              <p className="mt-1 text-xs text-slate-600 font-medium">
                Winner: Cost Control, Delay Debt, and Budget Restraint
              </p>

              {/* Fast City Vital Signs */}
              <div className="mt-5 grid grid-cols-2 gap-3 w-full sm:w-auto">
                <div className="rounded-xl border border-white/80 bg-white/80 p-3 shadow-xs">
                  <div className="text-[11px] text-slate-500 font-medium">Track Built</div>
                  <div className="font-fig text-xl font-bold text-slate-900">
                    {CITIES.MAA.openKm} <span className="text-xs font-normal text-slate-500">km</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                    {CITIES.MAA.stations} active stations
                  </div>
                </div>

                <div className="rounded-xl border border-white/80 bg-white/80 p-3 shadow-xs">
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

          {/* ============================================================ */}
          {/* THE 8 ROUNDS MATCH BREAKDOWN GRID */}
          {/* ============================================================ */}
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
                        : 'border-slate-200/80 bg-white/80 hover:bg-white hover:border-slate-300 hover:shadow-xs text-slate-800'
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
                      <span className={isBLR ? 'font-bold text-blue-600 dark:text-blue-400' : isSelected ? 'text-slate-400' : 'text-slate-600'}>
                        {r.blr.label}
                      </span>
                      <span className={isSelected ? 'text-slate-500' : 'text-slate-400'}>vs</span>
                      <span className={!isBLR ? 'font-bold text-orange-600 dark:text-orange-400' : isSelected ? 'text-slate-400' : 'text-slate-600'}>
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
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white/90 p-4 transition-all animate-in fade-in duration-200 shadow-sm backdrop-blur-md">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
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

          {/* Quick takeaway & Scroll guidance */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/60 pt-4 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900">Verdict:</span>
              <span>Bengaluru delivered 96.1 km vs 54.1 km; Chennai holds overruns to +11.2% vs +28.2%.</span>
            </div>
            <a
              href="#central-journey"
              className="btn-tactile font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1.5 bg-blue-50/80 hover:bg-blue-100 px-3.5 py-1.5 rounded-full border border-blue-200 shadow-xs"
            >
              <span>Scroll down to ride with the Metro</span>
              <span className="text-sm">↓</span>
            </a>
          </div>
        </div>

        {/* Initial Loading Message while train rushes in */}
        {!metroArrived && (
          <div className="mt-12 text-center text-xs font-mono text-slate-600 animate-pulse">
            RAPID TRANSIT TRAIN RUNNING INTO SCREEN · DOCKING AT PLATFORM...
          </div>
        )}
      </div>
    </header>
  );
}
