import { useEffect, useRef, useState } from 'react';
import { CITIES, ROUNDS, SCORE } from '../data/overview.js';

const BATTLES = [
  {
    id: 'scale',
    number: '01',
    title: 'Network Scale & Track Reach',
    kicker: 'Round Winner: Bengaluru (+42.0 km lead)',
    routeText: 'BATTLE 01 // TRACK NETWORK SCALE',
    speed: '88 km/h',
    viaductKm: 'KM-96.1 // KM-54.1',
    verdict: 'Bengaluru has built significantly more track and moves triple the daily commuters.',
    blr: {
      headline: '96.1 km built',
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
      headline: '54.1 km built',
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
    kicker: 'Round Winner: Chennai (+17.0% lower overrun)',
    routeText: 'BATTLE 02 // CAPITAL & OVERRUN AUDIT',
    speed: '74 km/h',
    viaductKm: 'CR-12.8 // OVERRUN WEIGH-IN',
    verdict: 'Chennai restricted Phase 1 overrun to 11.2%, while Bengaluru absorbed ₹22,030 cr (+28.2%) in taxpayer excess.',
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
    kicker: 'Round Winner: Chennai (-6.2 years less delay)',
    routeText: 'BATTLE 03 // SCHEDULE INTEGRITY & SLIPS',
    speed: '62 km/h',
    viaductKm: 'DL-20.0 // DL-13.8 YRS',
    verdict: 'Neither city met original delivery promises, but Chennai stayed substantially closer to schedule.',
    blr: {
      headline: '20.0 years total delay',
      sub: '240 corridor-months of slipped targets',
      points: [
        { label: 'Delayed Corridors', val: '5 of 7 corridors', highlight: false },
        { label: 'Avg Corridor Delay', val: '48 months', highlight: false },
        { label: 'Worst Single Slip', val: '72 mo (Green Ext)', highlight: false },
        { label: 'Rolling Stock Bottleneck', val: 'Coach delivery lag', highlight: false },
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
        { label: 'Driverless Tech', val: 'Phase 2 underway', highlight: false },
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

        // Map progress to the 3 pages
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

  return (
    <section
      id="central-journey"
      ref={sectionRef}
      className="relative min-h-[260vh]"
    >
      {/* Sticky Viewport Stage: Flanks the Turning Metro with Left & Right Cards */}
      <div className="sticky top-16 h-[calc(100vh-4rem)] flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-6 pointer-events-none">
        
        {/* Top Control Bar & Stage Selector (Automotive / Aircraft Product Bar) */}
        <div className="relative z-30 mx-auto w-full max-w-7xl flex flex-wrap items-center justify-between gap-3 rounded-full border border-white/80 bg-white/60 px-5 py-2 shadow-sm backdrop-blur-xl pointer-events-auto">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-mono text-xs font-bold text-slate-800 tracking-wider">
              {cur.routeText}
            </span>
          </div>

          {/* Page Indicators */}
          <div className="flex items-center gap-1.5 bg-white/70 p-1 rounded-full border border-white/80">
            {BATTLES.map((b, idx) => {
              const isActive = activeBattleIndex === idx;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setActiveBattleIndex(idx);
                    if (sectionRef.current) {
                      const rect = sectionRef.current.getBoundingClientRect();
                      const totalDist = rect.height - window.innerHeight;
                      const targetTop = window.scrollY + rect.top + (idx / (BATTLES.length - 1)) * totalDist;
                      window.scrollTo({ top: targetTop, behavior: 'smooth' });
                    }
                  }}
                  className={`btn-tactile rounded-full px-3.5 py-1 text-xs font-bold transition-all cursor-pointer ${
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

          <div className="flex items-center gap-2 font-mono text-xs text-slate-600">
            <span className="font-fig font-bold text-slate-900 bg-white/80 px-2.5 py-0.5 rounded-full border border-white/80">
              {cur.kicker}
            </span>
          </div>
        </div>

        {/* ============================================================ */}
        {/* BILATERAL POPPING CARDS: LEFT (BLR) & RIGHT (MAA) */}
        {/* ============================================================ */}
        <div className="w-full max-w-7xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-[340px_1fr_340px] items-center gap-6">
          
          {/* LEFT: BENGALURU BATTLE CARD (Pops up with animation) */}
          <div
            key={`blr-${activeBattleIndex}`}
            className="pointer-events-auto transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in fade-in slide-in-from-left-8 zoom-in-95"
          >
            <div className="rounded-3xl border border-white/75 bg-white/45 p-6 shadow-xl backdrop-blur-xl relative overflow-hidden transition-all hover:bg-white/60">
              <div className="absolute top-0 left-0 w-2 h-full bg-[var(--blr)]" />

              <div className="flex items-center justify-between border-b border-slate-200/50 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--blr)] block">
                    Bengaluru · Namma Metro
                  </span>
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                    {cur.blr.headline}
                  </h3>
                </div>
                <span
                  className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded text-white shadow-xs"
                  style={{ background: cur.blr.tagColor }}
                >
                  {cur.blr.tag}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-600 font-medium">
                {cur.blr.sub}
              </p>

              <div className="mt-4 space-y-2">
                {cur.blr.points.map((pt, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-white/50 border border-white/70"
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
          </div>

          {/* CENTER: UNOBSTRUCTED FOR THE BIG TURNING 3D METRO */}
          <div className="hidden lg:flex flex-col items-center justify-center pointer-events-none">
            {/* Center Stage Title Ribbon */}
            <div className="rounded-full bg-white/60 border border-white/80 px-4 py-1 backdrop-blur-md text-xs font-bold text-slate-800 shadow-sm mb-4">
              {cur.title}
            </div>
            <div className="h-44" />
          </div>

          {/* RIGHT: CHENNAI BATTLE CARD (Pops up with animation) */}
          <div
            key={`maa-${activeBattleIndex}`}
            className="pointer-events-auto transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in fade-in slide-in-from-right-8 zoom-in-95"
          >
            <div className="rounded-3xl border border-white/75 bg-white/45 p-6 shadow-xl backdrop-blur-xl relative overflow-hidden transition-all hover:bg-white/60">
              <div className="absolute top-0 right-0 w-2 h-full bg-[var(--maa)]" />

              <div className="flex items-center justify-between border-b border-slate-200/50 pb-3">
                <span
                  className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded text-white shadow-xs"
                  style={{ background: cur.maa.tagColor }}
                >
                  {cur.maa.tag}
                </span>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--maa)] block">
                    Chennai · CMRL
                  </span>
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                    {cur.maa.headline}
                  </h3>
                </div>
              </div>

              <p className="mt-2 text-xs text-slate-600 font-medium text-right">
                {cur.maa.sub}
              </p>

              <div className="mt-4 space-y-2">
                {cur.maa.points.map((pt, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-white/50 border border-white/70"
                  >
                    <span
                      className={`font-fig font-bold ${
                        pt.highlight ? 'text-orange-700 font-extrabold' : 'text-slate-900'
                      }`}
                    >
                      {pt.val}
                    </span>
                    <span className="text-slate-600 font-medium">{pt.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Verdict Banner (Ultra-Transparent Glass Floating in Center) */}
        <div className="relative z-30 mx-auto w-full max-w-4xl pointer-events-auto">
          <div className="rounded-2xl border border-white/80 bg-white/60 px-5 py-3 shadow-lg backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs text-slate-800">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 uppercase tracking-wider">
                Audit Verdict:
              </span>
              <span className="font-medium text-slate-700">{cur.verdict}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-500 font-fig">
              <span>Page {activeBattleIndex + 1} of {BATTLES.length}</span>
              <div className="w-20 h-1.5 bg-slate-300/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-slate-900 rounded-full transition-all duration-300"
                  style={{ width: `${((activeBattleIndex + 1) / BATTLES.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
