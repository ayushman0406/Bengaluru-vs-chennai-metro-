import { useScrollProgress } from '../lib/hooks.js';

const PLATFORMS = [
  { id: 'hero', name: 'Grand Terminal', pct: 0 },
  { id: 'duel', name: 'Duel Arena', pct: 16 },
  { id: 'cost', name: 'Fiscal Weigh-Bridge', pct: 33 },
  { id: 'delays', name: 'Delay Radar', pct: 50 },
  { id: 'timeline', name: 'Track Momentum', pct: 67 },
  { id: 'corridors', name: 'All Corridors', pct: 84 },
  { id: 'sources', name: 'Audit Archives', pct: 100 },
];

export default function CentralTrackSpine() {
  const { progress, active } = useScrollProgress();

  return (
    <div
      className="pointer-events-none fixed inset-y-0 left-1/2 z-20 hidden -translate-x-1/2 lg:flex flex-col items-center justify-between w-16 opacity-30 hover:opacity-80 transition-opacity duration-300"
      aria-hidden="true"
    >
      {/* Dual Continuous Steel Rail Lines */}
      <div className="absolute inset-y-0 w-8 border-x-2 border-slate-300 bg-[repeating-linear-gradient(0deg,#e2e8f0,#e2e8f0_3px,transparent_3px,transparent_16px)]" />

      {/* Traveling Metro Carriage Marker following scroll */}
      <div
        className="absolute w-7 h-12 rounded-lg bg-gradient-to-b from-blue-600 via-slate-800 to-orange-600 border border-white shadow-lg transition-transform duration-100 ease-linear flex items-center justify-center -translate-x-1/2 left-1/2"
        style={{
          top: `${Math.min(96, Math.max(2, progress * 96))}%`,
        }}
      >
        <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b]" />
      </div>
    </div>
  );
}
