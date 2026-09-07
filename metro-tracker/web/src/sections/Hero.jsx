import { useState } from 'react';
import { CITIES, ROUNDS, SCORE, UPDATED_LABEL } from '../data/overview.js';

export default function Hero({ metroArrived }) {
  const [activeRoundId, setActiveRoundId] = useState(null);

  return (
    <header
      id="scorecard"
      className="relative min-h-[96vh] flex flex-col justify-between pt-20 pb-8 px-4 sm:px-6 lg:px-8"
    >
      {/* Top Editorial Masthead & Match Scoreboard */}
      <div
        className={`w-full max-w-7xl mx-auto flex flex-col items-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          metroArrived
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-6 pointer-events-none'
        }`}
      >
        {/* Dateline Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/60 px-4 py-1 text-xs font-semibold text-slate-700 shadow-xs backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-slate-900" />
          <span>CIVIC TRANSIT AUDIT · {UPDATED_LABEL}</span>
        </div>

        {/* Grand Score Display Floating Above the Metro */}
        <div className="mt-3 text-center">
          <div className="flex items-center justify-center gap-4 sm:gap-6 font-fig text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight">
            <span className="text-[var(--blr)] drop-shadow-xs">{SCORE.blr}</span>
            <span className="text-slate-400/80 font-light text-3xl sm:text-4xl">vs</span>
            <span className="text-[var(--maa)] drop-shadow-xs">{SCORE.maa}</span>
          </div>
          <p className="mt-1 text-xs sm:text-sm font-bold tracking-wide uppercase text-slate-800">
            Bengaluru leads by 2 rounds · 8 rounds verified
          </p>
        </div>
      </div>

      {/* ============================================================ */}
      {/* BILATERAL SEPARATE CARDS (Flanking the Metro Left & Right) */}
      {/* ============================================================ */}
      <div className="w-full max-w-7xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-[340px_1fr_340px] items-center gap-6 pointer-events-none">
        
        {/* LEFT CARD: BENGALURU (Ultra-Transparent Glass) */}
        <div
          className={`pointer-events-auto transition-all duration-700 delay-100 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            metroArrived
              ? 'opacity-100 translate-x-0 scale-100'
              : 'opacity-0 -translate-x-12 scale-95'
          }`}
        >
          <div className="rounded-3xl border border-white/70 bg-white/40 p-5 sm:p-6 shadow-xl backdrop-blur-xl relative overflow-hidden transition-all hover:bg-white/55">
            <div className="absolute top-0 left-0 w-2 h-full bg-[var(--blr)]" />

            {/* City Title */}
            <div className="flex items-center justify-between border-b border-slate-200/50 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--blr)] block">
                  {CITIES.BLR.agency} · {CITIES.BLR.system}
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Bengaluru
                </h2>
              </div>
              <span className="rounded-full bg-blue-600/15 border border-blue-600/30 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-700">
                5 Wins
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-600 font-medium">
              Scale & Speed Leader · 22.3 km delivered recently
            </p>

            {/* Metric Rows */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="text-xs text-slate-600 font-medium">Operational Track</span>
                <span className="font-fig text-base font-bold text-slate-900">
                  {CITIES.BLR.openKm} <span className="text-xs font-normal text-slate-500">km</span>
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="text-xs text-slate-600 font-medium">Active Stations</span>
                <span className="font-fig text-base font-bold text-slate-900">
                  {CITIES.BLR.stations} stations
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="text-xs text-slate-600 font-medium">Sanctioned Built</span>
                <span className="font-fig text-base font-bold text-blue-700">
                  37.6%
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="text-xs text-slate-600 font-medium">Cost Overrun</span>
                <span className="font-fig text-base font-bold text-amber-700">
                  +{(CITIES.BLR.overrunPct).toFixed(1)}% <span className="text-xs font-normal text-slate-500">(₹22k cr)</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER VIEWPORT: Completely Clean & Unobstructed for the Metro */}
        <div className="hidden lg:block h-32" />

        {/* RIGHT CARD: CHENNAI (Ultra-Transparent Glass) */}
        <div
          className={`pointer-events-auto transition-all duration-700 delay-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            metroArrived
              ? 'opacity-100 translate-x-0 scale-100'
              : 'opacity-0 translate-x-12 scale-95'
          }`}
        >
          <div className="rounded-3xl border border-white/70 bg-white/40 p-5 sm:p-6 shadow-xl backdrop-blur-xl relative overflow-hidden transition-all hover:bg-white/55">
            <div className="absolute top-0 right-0 w-2 h-full bg-[var(--maa)]" />

            {/* City Title */}
            <div className="flex items-center justify-between border-b border-slate-200/50 pb-3">
              <span className="rounded-full bg-orange-600/15 border border-orange-600/30 px-2.5 py-0.5 text-[10px] font-extrabold text-orange-700">
                3 Wins
              </span>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--maa)] block">
                  {CITIES.MAA.agency} · {CITIES.MAA.system}
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Chennai
                </h2>
              </div>
            </div>

            <p className="mt-2 text-xs text-slate-600 font-medium text-right">
              Fiscal Discipline Leader · Tighter Overrun Control
            </p>

            {/* Metric Rows */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="font-fig text-base font-bold text-slate-900">
                  {CITIES.MAA.openKm} <span className="text-xs font-normal text-slate-500">km</span>
                </span>
                <span className="text-xs text-slate-600 font-medium">Operational Track</span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="font-fig text-base font-bold text-slate-900">
                  {CITIES.MAA.stations} stations
                </span>
                <span className="text-xs text-slate-600 font-medium">Active Stations</span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="font-fig text-base font-bold text-emerald-700">
                  +11.2% <span className="text-xs font-normal text-slate-500">(₹9.1k cr)</span>
                </span>
                <span className="text-xs text-slate-600 font-medium">Cost Overrun</span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/50 p-2.5 border border-white/70">
                <span className="font-fig text-base font-bold text-emerald-700">
                  13.8 yrs
                </span>
                <span className="text-xs text-slate-600 font-medium">Delay Debt</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* ============================================================ */}
      {/* BOTTOM: 8-ROUND MATCH STRIP & SCROLL PROMPT */}
      {/* ============================================================ */}
      <div
        className={`w-full max-w-7xl mx-auto transition-all duration-700 delay-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          metroArrived
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-8 pointer-events-none'
        }`}
      >
        <div className="rounded-2xl border border-white/80 bg-white/50 p-3 sm:p-4 shadow-lg backdrop-blur-xl">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
              The 8 Scored Rounds (Select to Inspect)
            </span>
            <a
              href="#central-journey"
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <span>Scroll to start the page journey</span>
              <span>↓</span>
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {ROUNDS.map((r, idx) => {
              const isSelected = activeRoundId === r.id;
              const isBLR = r.winner === 'BLR';

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveRoundId(isSelected ? null : r.id)}
                  className={`btn-tactile text-left rounded-xl p-2 border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-slate-800 bg-slate-900 text-white shadow-md'
                      : 'border-white/80 bg-white/60 hover:bg-white/80 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider mb-0.5">
                    <span className={isSelected ? 'text-slate-400' : 'text-slate-500'}>
                      R0{idx + 1}
                    </span>
                    <span
                      className="font-extrabold px-1 rounded"
                      style={{
                        backgroundColor: isBLR ? '#2563EB' : '#EA580C',
                        color: '#ffffff',
                      }}
                    >
                      {r.winner}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold line-clamp-1">
                    {r.name}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Round Detail Panel */}
          {activeRoundId && (() => {
            const r = ROUNDS.find((item) => item.id === activeRoundId);
            if (!r) return null;
            const isBLR = r.winner === 'BLR';
            return (
              <div className="mt-3 rounded-xl border border-white/80 bg-white/80 p-3.5 shadow-sm animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                  <span className="font-bold text-xs text-slate-900">
                    Detailed Ruling: {r.name}
                  </span>
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded text-white"
                    style={{ background: isBLR ? 'var(--blr)' : 'var(--maa)' }}
                  >
                    Winner: {isBLR ? 'Bengaluru (Namma Metro)' : 'Chennai Metro'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600 font-medium">
                  {r.note}
                </p>
                <div className="mt-2 flex items-center justify-between font-fig text-xs font-bold">
                  <span className="text-blue-700">Bengaluru: {r.blr.label}</span>
                  <span className="text-orange-700">Chennai: {r.maa.label}</span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </header>
  );
}
