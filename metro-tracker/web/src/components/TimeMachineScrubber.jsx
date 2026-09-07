import { useState, useEffect, useRef, useMemo } from 'react';
import { CORRIDORS, CITIES } from '../data/overview.js';

const KEY_MILESTONES = [
  { year: 2011.9, label: '2011: First Deadlines Missed', note: 'BLR Phase 1 missed inaugural Dec 2011 deadline' },
  { year: 2016.3, label: '2016: BLR Purple Line', note: 'Cubbon Park–KSR links East & West' },
  { year: 2018.4, label: '2018: MAA Central Opens', note: 'Chennai Central connects Nehru Park' },
  { year: 2019.1, label: '2019: MAA Phase 1 Finished', note: 'AG-DMS–Washermanpet completes Phase 1' },
  { year: 2022.2, label: '2022: Wimco Nagar Extension', note: 'Chennai Blue Line northern extension' },
  { year: 2025.6, label: '2025: BLR Yellow Line', note: 'Electronics City line opens after 44m delay' },
  { year: 2026.6, label: '2026: Present Day', note: 'Aug 2026 civic snapshot' },
];

function parseYM(ym) {
  if (!ym) return null;
  const [y, m] = ym.split('-').map(Number);
  return y + (m - 1) / 12;
}

export default function TimeMachineScrubber({ currentYear, onChange }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const animFrameRef = useRef(null);
  const lastTickRef = useRef(null);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      lastTickRef.current = null;
      return;
    }

    const step = (timestamp) => {
      if (!lastTickRef.current) lastTickRef.current = timestamp;
      const delta = (timestamp - lastTickRef.current) / 1000;
      lastTickRef.current = timestamp;

      onChange((prev) => {
        const next = prev + delta * 0.8 * playbackSpeed;
        if (next >= 2026.65) {
          setIsPlaying(false);
          return 2026.65;
        }
        return next;
      });

      animFrameRef.current = requestAnimationFrame(step);
    };

    animFrameRef.current = requestAnimationFrame(step);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, playbackSpeed, onChange]);

  // Compute live stats for the current year
  const stats = useMemo(() => {
    let blrDelayDebt = 0;
    let maaDelayDebt = 0;
    let blrActiveOverruns = 0;
    let maaActiveOverruns = 0;

    CORRIDORS.forEach((c) => {
      const orig = parseYM(c.original);
      const opened = parseYM(c.opened);
      const exp = parseYM(c.expected);
      const isBLR = c.metro === 'BLR';

      if (orig && currentYear > orig) {
        const endDate = opened || exp || 2026.65;
        const effectiveEnd = Math.min(currentYear, endDate);
        const monthsOver = Math.max(0, Math.round((effectiveEnd - orig) * 12));

        if (isBLR) {
          blrDelayDebt += monthsOver;
          if (!opened || currentYear < opened) blrActiveOverruns += 1;
        } else {
          maaDelayDebt += monthsOver;
          if (!opened || currentYear < opened) maaActiveOverruns += 1;
        }
      }
    });

    // Approximate operational KM up to currentYear
    let blrKm = 0;
    let maaKm = 0;
    if (currentYear >= 2016.3) blrKm += 18.2; // Purple Phase 1
    if (currentYear >= 2017.5) blrKm += 24.1; // Green Phase 1
    if (currentYear >= 2021.0) blrKm += 15.0; // Reach extensions
    if (currentYear >= 2023.8) blrKm += 16.3; // Challaghatta & Whitefield
    if (currentYear >= 2024.9) blrKm += 3.14; // Madavara
    if (currentYear >= 2025.6) blrKm += 19.15; // Yellow Line

    if (currentYear >= 2015.5) maaKm += 10.0; // Alandur-Koyambedu
    if (currentYear >= 2018.4) maaKm += 22.0; // Central completed
    if (currentYear >= 2019.1) maaKm += 13.1; // Phase 1 completed
    if (currentYear >= 2022.2) maaKm += 9.0;  // Wimco Nagar

    // Clamp to published totals at Aug 2026
    blrKm = Math.min(CITIES.BLR.openKm, Number(blrKm.toFixed(1)));
    maaKm = Math.min(CITIES.MAA.openKm, Number(maaKm.toFixed(1)));

    return {
      blrDelayDebt,
      maaDelayDebt,
      blrActiveOverruns,
      maaActiveOverruns,
      blrKm,
      maaKm,
    };
  }, [currentYear]);

  const displayYear = Math.floor(currentYear);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIndex = Math.min(11, Math.floor((currentYear - displayYear) * 12));
  const currentMonthLabel = `${monthNames[monthIndex]} ${displayYear}`;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
      {/* Header Bar with Time Machine Badge and Play Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 border border-blue-200 text-blue-600 shadow-xs">
            <svg className="h-5 w-5 animate-spin" style={{ animationDuration: isPlaying ? '3s' : '0s' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="8" />
              <path d="M12 6v6l4 2" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="kicker text-[10px] tracking-widest text-blue-700 font-bold">Interactive Simulation</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <h4 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              15-Year Timeline Machine (2011 — 2026)
            </h4>
          </div>
        </div>

        {/* Playback Controls & Speed Toggle */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`btn-tactile flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer transition-all ${
              isPlaying
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-gradient-to-r from-blue-600 to-orange-600 text-white shadow-xs hover:opacity-95'
            }`}
          >
            {isPlaying ? (
              <>
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
                <span>Pause</span>
              </>
            ) : (
              <>
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>{currentYear >= 2026.6 ? 'Replay Timeline' : 'Play Timeline'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPlaybackSpeed((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
            className="btn-tactile rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-fig font-bold text-slate-700 hover:bg-slate-100"
          >
            {playbackSpeed}x
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onChange(2026.65);
            }}
            className="btn-tactile rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Present
          </button>
        </div>
      </div>

      {/* Ticking Date & Real-Time Impact Counters */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Current Date Display */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Simulation Date</span>
          <p className="font-fig mt-1 text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            {currentMonthLabel}
          </p>
          <span className="text-[11px] text-slate-500">
            {currentYear >= 2026.6 ? 'Live Snapshot Target' : 'Historical Reconstruction'}
          </span>
        </div>

        {/* BLR vs MAA Delay Debt Ticker */}
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">Accumulated Delay Debt</span>
            <span className="text-[10px] font-bold text-rose-700">BLR / MAA</span>
          </div>
          <div className="font-fig mt-1 flex items-baseline gap-1.5 text-xl sm:text-2xl font-bold">
            <span className="text-blue-700">+{stats.blrDelayDebt}m</span>
            <span className="text-slate-400 text-sm font-normal">vs</span>
            <span className="text-orange-700">+{stats.maaDelayDebt}m</span>
          </div>
          <span className="text-[11px] text-rose-700 font-medium">Corridor-months breached past target</span>
        </div>

        {/* BLR Operational Track */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800">BLR In Service</span>
          <p className="font-fig mt-1 text-xl sm:text-2xl font-extrabold text-blue-950">
            {stats.blrKm} <span className="text-xs font-normal text-blue-700">km</span>
          </p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-blue-200">
            <div
              className="h-full bg-blue-600 transition-all duration-150"
              style={{ width: `${(stats.blrKm / CITIES.BLR.openKm) * 100}%` }}
            />
          </div>
        </div>

        {/* MAA Operational Track */}
        <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-orange-800">MAA In Service</span>
          <p className="font-fig mt-1 text-xl sm:text-2xl font-extrabold text-orange-950">
            {stats.maaKm} <span className="text-xs font-normal text-orange-700">km</span>
          </p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-orange-200">
            <div
              className="h-full bg-orange-600 transition-all duration-150"
              style={{ width: `${(stats.maaKm / CITIES.MAA.openKm) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Slider Track */}
      <div className="mt-6">
        <div className="relative flex items-center">
          <input
            type="range"
            min={2011.0}
            max={2026.65}
            step={0.05}
            value={currentYear}
            onChange={(e) => {
              setIsPlaying(false);
              onChange(parseFloat(e.target.value));
            }}
            aria-label="Time machine year slider"
            className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 transition-all duration-75 focus:outline-none"
            style={{
              background: `linear-gradient(to right, #2563EB 0%, #EA580C ${
                ((currentYear - 2011) / (2026.65 - 2011)) * 100
              }%, #E2E8F0 ${((currentYear - 2011) / (2026.65 - 2011)) * 100}%, #E2E8F0 100%)`,
            }}
          />
        </div>

        {/* Year Ticks */}
        <div className="mt-2 flex justify-between text-[11px] font-fig text-slate-500 font-medium">
          <span>2011 (P1 Promises)</span>
          <span>2015</span>
          <span>2018</span>
          <span>2021</span>
          <span>2024</span>
          <span className="text-slate-900 font-bold">2026 (Aug Snapshot)</span>
        </div>
      </div>

      {/* Milestone Jump Chips */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mr-1">Milestones:</span>
        {KEY_MILESTONES.map((m) => {
          const isActive = Math.abs(currentYear - m.year) < 0.8;
          return (
            <button
              key={m.label}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChange(m.year);
              }}
              title={m.note}
              className={`btn-tactile rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
