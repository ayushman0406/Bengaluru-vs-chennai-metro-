import { useEffect, useRef, useState } from 'react';
import { CITIES, ROUNDS, SCORE } from '../data/overview.js';

const BATTLES = [
  {
    id: 'scale',
    number: '01',
    title: 'Network Scale & Track Reach',
    kicker: 'Battle Winner: Bengaluru (+42.0 km lead)',
    routeText: 'STAGE 01: HIGH-SPEED TRACK EXPANSION',
    speed: '88 km/h',
    viaductKm: 'PK-42.0',
    image: '/assets/metro_curving_viaduct.jpg',
    verdict: 'Bengaluru has built significantly more track (96.1 km vs 54.1 km) and serves triple the daily commuters.',
    blr: {
      headline: '96.1 km in service',
      sub: '37.6% of sanctioned network built',
      points: [
        { label: 'Operational Route', val: '96.1 km', highlight: true },
        { label: 'Active Stations', val: '83 stations', highlight: true },
        { label: 'Delivered (Last 24 Mo)', val: '22.3 km', highlight: true },
        { label: 'Daily Commuters', val: '~1,050,000 / day', highlight: false },
      ],
      tag: 'Scale Victor',
      tagColor: 'var(--blr)',
    },
    maa: {
      headline: '54.1 km in service',
      sub: '31.3% of sanctioned network built',
      points: [
        { label: 'Operational Route', val: '54.1 km', highlight: false },
        { label: 'Active Stations', val: '41 stations', highlight: false },
        { label: 'Delivered (Last 24 Mo)', val: '0.0 km', highlight: false },
        { label: 'Daily Commuters', val: '~360,000 / day', highlight: false },
      ],
      tag: 'Runner-Up',
      tagColor: '#64748b',
    },
  },
  {
    id: 'cost',
    number: '02',
    title: 'Financial Discipline & Overruns',
    kicker: 'Battle Winner: Chennai (+17.0% lower overrun)',
    routeText: 'STAGE 02: CAPITAL OVERRUN WEIGH-IN',
    speed: '74 km/h',
    viaductKm: 'CR-12.8',
    image: '/assets/metro_studio_profile.jpg',
    verdict: 'Chennai restricted Phase 1 overrun to 11.2%, while Bengaluru ballooned by ₹22,030 cr (+28.2%).',
    blr: {
      headline: '₹22,030 cr overrun',
      sub: '+28.2% above sanctioned budget',
      points: [
        { label: 'Sanctioned Cost', val: '₹78,140 cr', highlight: false },
        { label: 'Revised Cost', val: '₹100,170 cr', highlight: false },
        { label: 'Taxpayer Overrun', val: '₹22,030 cr', highlight: false },
        { label: 'Cost per Kilometre', val: '₹392 cr / km', highlight: true },
      ],
      tag: 'Higher Waste',
      tagColor: '#dc2626',
    },
    maa: {
      headline: '₹9,170 cr overrun',
      sub: '+11.2% above sanctioned budget',
      points: [
        { label: 'Sanctioned Cost', val: '₹81,870 cr', highlight: false },
        { label: 'Revised Cost', val: '₹91,040 cr', highlight: false },
        { label: 'Taxpayer Overrun', val: '₹9,170 cr', highlight: true },
        { label: 'Cost per Kilometre', val: '₹525 cr / km', highlight: false },
      ],
      tag: 'Fiscal Victor',
      tagColor: 'var(--maa)',
    },
  },
  {
    id: 'delays',
    number: '03',
    title: 'Deadlines & Delay Debt',
    kicker: 'Battle Winner: Chennai (-6.2 years less delay)',
    routeText: 'STAGE 03: SCHEDULE INTEGRITY & SIGNALS',
    speed: '62 km/h',
    viaductKm: 'DL-20.0',
    image: '/assets/metro_rush_in.jpg',
    verdict: 'Neither city met original targets, but Chennai stayed much closer to its promised timeline.',
    blr: {
      headline: '20.0 years total delay',
      sub: '240 corridor-months of slipped targets',
      points: [
        { label: 'Delayed Corridors', val: '5 of 7 corridors', highlight: false },
        { label: 'Avg Corridor Delay', val: '48 months', highlight: false },
        { label: 'Worst Single Slip', val: '72 mo (Green Ext)', highlight: false },
        { label: 'Phase 2 Bottleneck', val: 'Rolling stock supply', highlight: false },
      ],
      tag: 'Longer Slips',
      tagColor: '#dc2626',
    },
    maa: {
      headline: '13.8 years total delay',
      sub: '166 corridor-months of slipped targets',
      points: [
        { label: 'Delayed Corridors', val: '6 of 6 corridors', highlight: false },
        { label: 'Avg Corridor Delay', val: '28 months', highlight: true },
        { label: 'Worst Single Slip', val: '38 mo (Phase 1)', highlight: true },
        { label: 'Driverless Tech', val: 'Phase 2 in work', highlight: false },
      ],
      tag: 'Schedule Victor',
      tagColor: 'var(--maa)',
    },
  },
];

export default function CentralMetroStory() {
  const [activeBattleIndex, setActiveBattleIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const sectionRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const totalScrollable = rect.height - windowHeight;

      if (totalScrollable > 0) {
        const scrolled = -rect.top;
        const progress = Math.min(1, Math.max(0, scrolled / totalScrollable));
        setScrollProgress(progress);

        if (progress < 0.33) {
          setActiveBattleIndex(0);
        } else if (progress < 0.67) {
          setActiveBattleIndex(1);
        } else {
          setActiveBattleIndex(2);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const cur = BATTLES[activeBattleIndex];

  // Dynamic 3D transform calculations driven by scroll
  const trainTranslateX = Math.sin(scrollProgress * Math.PI * 2) * 35;
  const trainTranslateY = (scrollProgress - 0.5) * -25;
  const trainScale = 1 + Math.sin(scrollProgress * Math.PI) * 0.08;
  const trainRotateY = (scrollProgress - 0.5) * 12;

  return (
    <section
      id="central-journey"
      ref={sectionRef}
      className="relative bg-slate-100 border-b border-slate-200 min-h-[260vh]"
    >
      {/* Sticky Viewport Stage */}
      <div className="sticky top-16 h-[calc(100vh-4rem)] flex flex-col justify-between overflow-hidden px-4 sm:px-6 lg:px-8 py-4">
        
        {/* Top Control Bar & Telemetry HUD */}
        <div className="relative z-30 mx-auto w-full max-w-5xl flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 sm:px-6 py-2.5 shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-mono text-xs font-bold text-slate-800 tracking-wider">
              {cur.routeText}
            </span>
          </div>

          {/* Interactive Chapter Selector Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-full border border-slate-200">
            {BATTLES.map((b, idx) => {
              const isActive = activeBattleIndex === idx;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setActiveBattleIndex(idx);
                    // Smoothly scroll to that section proportion
                    if (sectionRef.current) {
                      const rect = sectionRef.current.getBoundingClientRect();
                      const totalDist = rect.height - window.innerHeight;
                      const targetTop = window.scrollY + rect.top + (idx / (BATTLES.length - 1)) * totalDist;
                      window.scrollTo({ top: targetTop, behavior: 'smooth' });
                    }
                  }}
                  className={`btn-tactile rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                  }`}
                >
                  <span className="opacity-50 mr-1">{b.number}</span>
                  {b.id === 'scale' ? 'Scale' : b.id === 'cost' ? 'Cost' : 'Delays'}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="text-slate-500 hidden md:inline">{cur.viaductKm}</span>
            <span className="font-fig font-bold text-slate-900 bg-slate-50 px-2.5 py-0.5 rounded border border-slate-200">
              <span className="text-blue-600">{cur.speed}</span>
            </span>
          </div>
        </div>

        {/* ============================================================ */}
        {/* THE CENTER STAGE: METRO TRAIN IN BACKGROUND / MID-GROUND */}
        {/* ============================================================ */}
        <div className="perspective-stage absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-10">
          <div
            className="relative w-full max-w-6xl px-4 flex items-center justify-center transition-transform duration-300 ease-out"
            style={{
              transform: `perspective(1000px) rotateY(${trainRotateY}deg) scale(${trainScale}) translateX(${trainTranslateX}px) translateY(${trainTranslateY}px)`,
            }}
          >
            {/* The Active Angle of the Metro Train */}
            <img
              src={cur.image}
              alt="Aerodynamic modern rapid transit train"
              className="w-full h-auto max-h-[520px] object-contain drop-shadow-[0_25px_35px_rgba(0,0,0,0.25)] transition-opacity duration-500 ease-in-out"
            />
            {/* Ambient floor shadow */}
            <div className="absolute -bottom-8 inset-x-20 h-10 rounded-full bg-slate-900/15 blur-2xl" />
          </div>
        </div>

        {/* ============================================================ */}
        {/* FOREGROUND: NEW CONTENT DISPLAYED DIRECTLY IN FRONT OF TRAIN */}
        {/* ============================================================ */}
        <div className="relative z-20 mx-auto w-full max-w-5xl my-auto pointer-events-auto">
          <div className="rounded-3xl border-2 border-slate-200/90 bg-white/95 p-6 sm:p-8 shadow-2xl backdrop-blur-xl transition-all duration-500 animate-in fade-in zoom-in-95">
            {/* Card Header: Battle Name and Decision */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                  Round 0{activeBattleIndex + 1} Comparison
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  {cur.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="rounded-full px-3.5 py-1 text-xs font-extrabold text-white shadow-xs"
                  style={{
                    backgroundColor: activeBattleIndex === 0 ? 'var(--blr)' : 'var(--maa)',
                  }}
                >
                  ✓ {cur.kicker}
                </span>
              </div>
            </div>

            {/* Side-by-Side Dual City Stats */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Bengaluru Panel */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 relative overflow-hidden transition-all hover:bg-white hover:shadow-sm">
                <div className="absolute top-0 left-0 w-2 h-full bg-[var(--blr)]" />
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <span className="font-fig font-bold text-xs text-[var(--blr)] uppercase tracking-wider">
                    Bengaluru · Namma Metro
                  </span>
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded text-white"
                    style={{ background: cur.blr.tagColor }}
                  >
                    {cur.blr.tag}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="font-fig text-2xl sm:text-3xl font-bold text-slate-900">
                    {cur.blr.headline}
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">
                    {cur.blr.sub}
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {cur.blr.points.map((pt, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs py-1 border-b border-slate-100"
                    >
                      <span className="text-slate-600 font-medium">{pt.label}</span>
                      <span
                        className={`font-fig font-bold ${
                          pt.highlight ? 'text-blue-700 font-extrabold' : 'text-slate-900'
                        }`}
                      >
                        {pt.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Chennai Panel */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 relative overflow-hidden transition-all hover:bg-white hover:shadow-sm">
                <div className="absolute top-0 right-0 w-2 h-full bg-[var(--maa)]" />
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded text-white"
                    style={{ background: cur.maa.tagColor }}
                  >
                    {cur.maa.tag}
                  </span>
                  <span className="font-fig font-bold text-xs text-[var(--maa)] uppercase tracking-wider">
                    Chennai · CMRL
                  </span>
                </div>

                <div className="mt-3">
                  <div className="font-fig text-2xl sm:text-3xl font-bold text-slate-900">
                    {cur.maa.headline}
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">
                    {cur.maa.sub}
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {cur.maa.points.map((pt, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs py-1 border-b border-slate-100"
                    >
                      <span className="text-slate-600 font-medium">{pt.label}</span>
                      <span
                        className={`font-fig font-bold ${
                          pt.highlight ? 'text-orange-700 font-extrabold' : 'text-slate-900'
                        }`}
                      >
                        {pt.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Bottom Verdict Line */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 text-xs text-slate-700 font-medium">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">Civic Audit Verdict:</span>
                <span>{cur.verdict}</span>
              </div>
              <span className="font-fig text-slate-400">
                Stage {activeBattleIndex + 1} of {BATTLES.length}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Progress Tracker */}
        <div className="relative z-30 mx-auto w-full max-w-5xl flex items-center justify-between gap-4 text-xs text-slate-500 font-medium pb-1">
          <span className="font-bold text-slate-800">Track Progress: Stage 0{activeBattleIndex + 1}</span>
          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
            <div
              className="h-full bg-slate-900 rounded-full transition-all duration-200"
              style={{ width: `${Math.max(12, scrollProgress * 100)}%` }}
            />
          </div>
          <span className="font-fig font-bold text-slate-700">
            {Math.round(scrollProgress * 100)}% Traversed
          </span>
        </div>

      </div>
    </section>
  );
}
