import { useEffect, useState } from 'react';

export default function AnimatedMetroStage({ onComplete, autoStart = true }) {
  const [arrived, setArrived] = useState(false);
  const [speed, setSpeed] = useState(96);
  const [headlights, setHeadlights] = useState(true);

  useEffect(() => {
    if (!autoStart) return;

    // Decelerate speed counter from 96 km/h to 0 km/h
    const interval = setInterval(() => {
      setSpeed((prev) => {
        if (prev <= 0) {
          clearInterval(interval);
          return 0;
        }
        return Math.max(0, prev - 7);
      });
    }, 90);

    // Trigger arrival completion at 1.4s
    const timer = setTimeout(() => {
      setArrived(true);
      setSpeed(0);
      if (onComplete) onComplete();
    }, 1400);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [autoStart, onComplete]);

  const handleSkip = () => {
    setArrived(true);
    setSpeed(0);
    if (onComplete) onComplete();
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto overflow-hidden rounded-3xl border-2 border-slate-200 bg-gradient-to-b from-slate-50 via-white to-slate-100 shadow-xl">
      {/* Visual Telemetry Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 sm:px-6 py-2.5 text-xs font-mono backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              arrived ? 'bg-emerald-500' : 'bg-amber-500 animate-ping'
            }`}
          />
          <span className="font-bold text-slate-800 tracking-wider">
            {arrived ? 'PLATFORM 01 · TRAIN DOCKED' : 'EXPRESS RAPID TRANSIT · APPROACHING'}
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px]">
          <span className="text-slate-500 hidden sm:inline">TRACTION: 750V DC / 25kV AC</span>
          <span className="font-fig font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            SPEED: <span className="text-blue-600">{speed}</span> KM/H
          </span>
          {!arrived && (
            <button
              type="button"
              onClick={handleSkip}
              className="text-blue-600 hover:text-blue-800 font-bold underline cursor-pointer text-[11px]"
            >
              Skip Intro
            </button>
          )}
        </div>
      </div>

      {/* 3D Perspective Railway Stage */}
      <div className="perspective-stage relative aspect-[16/9] sm:aspect-[21/9] w-full flex items-center justify-center overflow-hidden bg-white">
        {/* Dynamic Track Rails Underneath */}
        <div className="absolute inset-x-0 bottom-0 h-28 pointer-events-none opacity-40">
          <div
            className={`h-full w-full bg-[linear-gradient(180deg,transparent_0%,rgba(203,213,225,0.4)_100%)] ${
              !arrived ? 'animate-track-stream' : ''
            }`}
          />
          {/* Central Track lines converging in perspective */}
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 1000 200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="420" y1="0" x2="200" y2="200" stroke="#94a3b8" strokeWidth="3" />
            <line x1="580" y1="0" x2="800" y2="200" stroke="#94a3b8" strokeWidth="3" />
            {/* Sleepers */}
            {[...Array(8)].map((_, i) => (
              <line
                key={i}
                x1={390 - i * 22}
                y1={25 * i}
                x2={610 + i * 22}
                y2={25 * i}
                stroke="#cbd5e1"
                strokeWidth="2.5"
              />
            ))}
          </svg>
        </div>

        {/* Headlight beam overlay */}
        {headlights && (
          <div
            className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${
              arrived ? 'opacity-30' : 'opacity-80'
            }`}
          >
            <div className="w-[500px] h-[350px] rounded-full bg-[radial-gradient(circle,rgba(219,234,254,0.8)_0%,transparent_70%)] blur-2xl headlight-pulse" />
          </div>
        )}

        {/* THE METRO TRAIN IMAGE (Rushing In / Docked) */}
        <div
          className={`relative z-10 w-full max-w-4xl px-4 flex items-center justify-center transition-all duration-700 ${
            !arrived ? 'animate-metro-arrive' : 'scale-100 translate-y-0'
          }`}
        >
          <img
            src={arrived ? '/assets/metro_studio_profile.jpg' : '/assets/metro_rush_in.jpg'}
            alt="Aerodynamic modern rapid transit train"
            className="w-full h-auto max-h-[380px] object-contain drop-shadow-2xl transition-all duration-500"
          />
        </div>

        {/* Soft Ambient Shadow Underneath Train */}
        <div className="absolute bottom-6 inset-x-24 h-6 rounded-full bg-slate-900/10 blur-xl pointer-events-none" />
      </div>

      {/* Bottom Stage Control & Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/80 px-4 sm:px-6 py-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800">Livery:</span>
          <span>Bespoke Aerodynamic Cab with Dual Transit Stripe</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setHeadlights((v) => !v)}
            className="btn-tactile rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
          >
            {headlights ? 'Dim Headlights' : 'High-Beams'}
          </button>
        </div>
      </div>
    </div>
  );
}
