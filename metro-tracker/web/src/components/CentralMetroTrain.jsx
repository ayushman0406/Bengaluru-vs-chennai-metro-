import { useState, useEffect, useRef } from 'react';

const SECTIONS = [
  { id: 'hero', name: 'Grand Central Terminal', code: 'TERM-00', speed: 0 },
  { id: 'duel', name: 'Head-to-Head Duel Arena', code: 'STN-01', speed: 65 },
  { id: 'cost', name: 'Fiscal Overrun Weigh-Bridge', code: 'STN-02', speed: 45 },
  { id: 'delays', name: 'Schedule Integrity Radar', code: 'STN-03', speed: 30 },
  { id: 'timeline', name: 'Track Laying Momentum', code: 'STN-04', speed: 80 },
  { id: 'corridors', name: 'Network Corridors Junction', code: 'STN-05', speed: 70 },
  { id: 'sources', name: 'Public Audit Depot', code: 'DEPOT-06', speed: 0 },
];

export default function CentralMetroTrain({ activeSection = 'hero' }) {
  const [highBeams, setHighBeams] = useState(true);
  const [hornRipples, setHornRipples] = useState([]);
  const [speed, setSpeed] = useState(0);
  const lastScrollY = useRef(0);
  const lastTime = useRef(Date.now());
  const speedDecayRef = useRef(null);

  // Compute scroll velocity dynamically to drive speedometer
  useEffect(() => {
    function handleScroll() {
      const now = Date.now();
      const dt = Math.max(1, now - lastTime.current);
      const dy = Math.abs(window.scrollY - lastScrollY.current);
      const currentVelocity = Math.min(95, Math.round((dy / dt) * 75));

      setSpeed((prev) => Math.max(currentVelocity, Math.round(prev * 0.8 + currentVelocity * 0.2)));
      lastScrollY.current = window.scrollY;
      lastTime.current = now;
    }

    window.addEventListener('scroll', handleScroll, { passive: true });

    const interval = setInterval(() => {
      setSpeed((prev) => (prev > 1 ? Math.round(prev * 0.88) : 0));
    }, 100);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearInterval(interval);
    };
  }, []);

  const triggerHorn = () => {
    const id = Date.now();
    setHornRipples((prev) => [...prev, id]);
    setTimeout(() => {
      setHornRipples((prev) => prev.filter((item) => item !== id));
    }, 1200);
  };

  const currentStn = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  return (
    <div className="relative mx-auto w-full max-w-4xl px-2 py-8 select-none">
      {/* Interactive Controls & Telemetry HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-sm backdrop-blur-md">
        {/* Left: Active Destination LED Badge */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-fig text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {currentStn.code}
              </span>
              <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                In-Transit Service
              </span>
            </div>
            <p className="text-sm font-semibold tracking-tight text-slate-800">
              {currentStn.name}
            </p>
          </div>
        </div>

        {/* Right: Interactive Train Actions & Telemetry */}
        <div className="flex items-center gap-2.5">
          {/* Real-time Speedometer */}
          <div className="flex items-baseline gap-1 rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5 text-right font-fig">
            <span className="text-xl font-bold text-slate-900 tracking-tight">
              {speed}
            </span>
            <span className="text-[11px] font-medium text-slate-500">km/h</span>
          </div>

          {/* High Beams Toggle */}
          <button
            type="button"
            onClick={() => setHighBeams((v) => !v)}
            className={`btn-tactile flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              highBeams
                ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            title="Toggle projector high beams"
          >
            <svg className="h-4 w-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" />
            </svg>
            <span>{highBeams ? 'Beams ON' : 'Beams OFF'}</span>
          </button>

          {/* Sound Horn Chime */}
          <button
            type="button"
            onClick={triggerHorn}
            className="btn-tactile flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shadow-sm"
            title="Sound the train arrival chime"
          >
            <svg className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
            <span>Sound Chime</span>
          </button>
        </div>
      </div>

      {/* Flagship Vector Metro Train Centerpiece */}
      <div className="relative mx-auto flex flex-col items-center">
        {/* Visual Horn Soundwave Shockwaves */}
        {hornRipples.map((id) => (
          <div
            key={id}
            className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full border-4 border-blue-400/40 animate-ping"
          />
        ))}

        {/* Projector Volumetric Headlight Cones */}
        {highBeams && (
          <div
            className="pointer-events-none absolute top-[280px] z-0 flex w-full justify-center transition-opacity duration-300"
            aria-hidden="true"
          >
            {/* Left Beam (BLR Royal Cobalt Glow) */}
            <div
              className="h-[320px] w-[340px] -rotate-6 transform-gpu opacity-45 blur-2xl"
              style={{
                background: 'radial-gradient(ellipse at top, rgba(37, 99, 235, 0.45) 0%, rgba(254, 240, 138, 0.3) 30%, transparent 70%)',
              }}
            />
            {/* Right Beam (MAA Terracotta Vermilion Glow) */}
            <div
              className="h-[320px] w-[340px] rotate-6 transform-gpu opacity-45 blur-2xl"
              style={{
                background: 'radial-gradient(ellipse at top, rgba(234, 88, 12, 0.45) 0%, rgba(254, 240, 138, 0.3) 30%, transparent 70%)',
              }}
            />
          </div>
        )}

        {/* The Detailed SVG Metro Train */}
        <div className="relative z-10 w-full max-w-[620px] transition-transform duration-300 ease-out hover:scale-[1.01]">
          <svg
            viewBox="0 0 600 480"
            className="w-full drop-shadow-[0_20px_40px_rgba(15,23,42,0.12)] filter"
            aria-label="High-detail aerodynamic metro train comparing Bengaluru and Chennai networks"
            role="img"
          >
            <defs>
              {/* Metallic Stainless Steel Train Body Gradients */}
              <linearGradient id="cab-body-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#CBD5E1" />
                <stop offset="25%" stopColor="#F8FAFC" />
                <stop offset="50%" stopColor="#E2E8F0" />
                <stop offset="75%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>

              {/* Roof Catenary Hood */}
              <linearGradient id="roof-hood" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>

              {/* Windshield Glass Horizon Reflection */}
              <linearGradient id="windshield-glass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="45%" stopColor="#1E293B" />
                <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.4" />
                <stop offset="75%" stopColor="#0F172A" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>

              {/* Headlight Reflector */}
              <radialGradient id="headlight-lamp" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#CA8A04" />
              </radialGradient>

              {/* Steel Wheel Gradients */}
              <linearGradient id="steel-rail" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#94A3B8" />
                <stop offset="50%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
            </defs>

            {/* 1. Overhead Pantograph & Catenary Contact */}
            <g id="pantograph" stroke="#64748B" strokeWidth="3" strokeLinecap="round">
              <line x1="260" y1="50" x2="300" y2="18" />
              <line x1="340" y1="50" x2="300" y2="18" />
              <line x1="280" y1="18" x2="320" y2="18" stroke="#334155" strokeWidth="5" />
              {/* Overhead Catenary Cable Wire */}
              <line x1="40" y1="18" x2="560" y2="18" stroke="#94A3B8" strokeWidth="2" strokeDasharray="6 4" />
            </g>

            {/* 2. Aerodynamic Roof Hood & HVAC Pods */}
            <path
              d="M170 85 Q300 68 430 85 L445 120 Q300 110 155 120 Z"
              fill="url(#roof-hood)"
            />
            {/* Aerodynamic HVAC Pod vents */}
            <rect x="230" y="80" width="140" height="12" rx="4" fill="#334155" />
            <line x1="245" y1="86" x2="355" y2="86" stroke="#64748B" strokeWidth="2" strokeDasharray="4 3" />

            {/* 3. Main Aerodynamic Cab Body Shell */}
            <path
              d="M 150 115 
                 Q 300 102 450 115 
                 C 495 130 520 185 525 285 
                 C 528 340 515 390 495 405 
                 C 440 425 380 430 300 430 
                 C 220 430 160 425 105 405 
                 C 85 390 72 340 75 285 
                 C 80 185 105 130 150 115 Z"
              fill="url(#cab-body-grad)"
              stroke="#94A3B8"
              strokeWidth="2"
            />

            {/* 4. Bilateral City Livery Decals:
                LEFT = Bengaluru Royal Cobalt (#2563EB)
                RIGHT = Chennai Terracotta Vermilion (#EA580C) */}
            {/* Left Livery Wing (Bengaluru / Namma Metro) */}
            <path
              d="M 150 115 
                 Q 300 102 300 115 
                 L 300 430 
                 C 220 430 160 425 105 405 
                 C 85 390 72 340 75 285 
                 C 80 185 105 130 150 115 Z"
              fill="none"
              stroke="#2563EB"
              strokeWidth="10"
              strokeOpacity="0.8"
            />
            {/* Left Accent Racing Stripe */}
            <path
              d="M 90 280 Q 200 295 300 295"
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Right Livery Wing (Chennai Metro) */}
            <path
              d="M 300 115 
                 Q 300 102 450 115 
                 C 495 130 520 185 525 285 
                 C 528 340 515 390 495 405 
                 C 440 425 380 430 300 430 
                 L 300 115 Z"
              fill="none"
              stroke="#EA580C"
              strokeWidth="10"
              strokeOpacity="0.8"
            />
            {/* Right Accent Racing Stripe */}
            <path
              d="M 300 295 Q 400 295 510 280"
              fill="none"
              stroke="#C2410C"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Dual City Branding Badges on Cab Cowling */}
            {/* BLR Pill */}
            <rect x="190" y="325" width="90" height="26" rx="6" fill="#1E3A8A" />
            <text x="235" y="342" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
              BLR · 96.1 KM
            </text>

            {/* MAA Pill */}
            <rect x="320" y="325" width="90" height="26" rx="6" fill="#7C2D12" />
            <text x="365" y="342" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
              MAA · 54.1 KM
            </text>

            {/* 5. Dynamic LED Dot-Matrix Destination Sign */}
            <rect x="180" y="128" width="240" height="32" rx="6" fill="#020617" stroke="#334155" strokeWidth="2" />
            <text
              x="300"
              y="149"
              fill="#FBBF24"
              fontSize="12"
              fontWeight="bold"
              fontFamily="monospace"
              textAnchor="middle"
              className="tracking-widest filter drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]"
            >
              {currentStn.name.toUpperCase().slice(0, 24)}
            </text>

            {/* 6. Panoramic Aerodynamic Windshield */}
            <path
              d="M 175 168 
                 Q 300 156 425 168 
                 C 455 180 470 220 475 270 
                 Q 300 285 125 270 
                 C 130 220 145 180 175 168 Z"
              fill="url(#windshield-glass)"
              stroke="#334155"
              strokeWidth="3"
            />

            {/* Windshield Center Wiper */}
            <line x1="300" y1="280" x2="320" y2="210" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
            <line x1="316" y1="205" x2="335" y2="245" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />

            {/* Driver Silhouette and Instrument Glare */}
            <circle cx="300" cy="235" r="14" fill="#0F172A" opacity="0.6" />
            <ellipse cx="300" cy="270" rx="32" ry="12" fill="#38BDF8" opacity="0.25" />

            {/* 7. Dual Projector Headlight Assemblies */}
            {/* Left Headlamp (BLR side) */}
            <g id="headlight-left">
              <rect x="135" y="310" width="46" height="34" rx="8" fill="#0F172A" stroke="#475569" strokeWidth="2" />
              <circle cx="158" cy="327" r="12" fill="url(#headlight-lamp)" className={highBeams ? 'neon-pulse' : ''} />
              <circle cx="158" cy="327" r="6" fill="#FFFFFF" />
            </g>

            {/* Right Headlamp (MAA side) */}
            <g id="headlight-right">
              <rect x="419" y="310" width="46" height="34" rx="8" fill="#0F172A" stroke="#475569" strokeWidth="2" />
              <circle cx="442" cy="327" r="12" fill="url(#headlight-lamp)" className={highBeams ? 'neon-pulse' : ''} />
              <circle cx="442" cy="327" r="6" fill="#FFFFFF" />
            </g>

            {/* Center High-Beam Spotlight Cluster */}
            <circle cx="300" cy="308" r="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="2" />
            <circle cx="300" cy="308" r="4" fill="#FEF08A" />

            {/* 8. Cowcatcher / Anti-Climber Lower Apron */}
            <path
              d="M 120 400 L 480 400 L 460 440 L 140 440 Z"
              fill="#1E293B"
              stroke="#0F172A"
              strokeWidth="2"
            />
            {/* Grille Slots */}
            <line x1="200" y1="415" x2="400" y2="415" stroke="#475569" strokeWidth="4" strokeDasharray="16 10" />

            {/* 9. Heavy Rail Bogie Assembly & Steel Rails */}
            {/* Left Steel Wheel */}
            <rect x="130" y="440" width="24" height="28" rx="4" fill="url(#steel-rail)" />
            {/* Right Steel Wheel */}
            <rect x="446" y="440" width="24" height="28" rx="4" fill="url(#steel-rail)" />

            {/* Continuous Running Steel Rails */}
            <rect x="40" y="460" width="520" height="12" rx="2" fill="url(#steel-rail)" />
            <line x1="40" y1="462" x2="560" y2="462" stroke="#CBD5E1" strokeWidth="2" />

            {/* Concrete / Wooden Cross-Sleepers (Railroad Ties) */}
            <line x1="70" y1="474" x2="530" y2="474" stroke="#94A3B8" strokeWidth="6" strokeDasharray="32 14" />
          </svg>
        </div>

        {/* Live Ground Rail Line Beneath the Train */}
        <div className="h-12 w-full max-w-[560px] border-x-4 border-slate-400 bg-[repeating-linear-gradient(0deg,#e2e8f0,#e2e8f0_6px,transparent_6px,transparent_24px)] flex items-center justify-center">
          <span className="text-[10px] font-mono font-bold tracking-widest text-slate-400 uppercase bg-white px-3 py-0.5 rounded-full border border-slate-200 shadow-xs">
            Standard Gauge 1435mm Continuous Welded Rail
          </span>
        </div>
      </div>
    </div>
  );
}
