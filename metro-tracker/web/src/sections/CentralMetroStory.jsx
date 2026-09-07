import { useEffect, useRef, useState } from 'react';
import { CITIES, ROUNDS, SCORE } from '../data/overview.js';

const CHAPTERS = [
  {
    id: 'scale',
    number: '01',
    title: 'Scale & Network Reach',
    kicker: 'Round Winner: Bengaluru (+42 km lead)',
    routeText: 'STAGE 01: NETWORK SCALE & EXPANSION',
    speed: '84 km/h',
    viaductKm: 'PK-42.0',
    verdict: 'Bengaluru has built significantly more track and serves nearly triple the daily ridership.',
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
    kicker: 'Round Winner: Chennai (+17% lower overrun)',
    routeText: 'STAGE 02: CAPITAL WEIGH-IN & OVERRUNS',
    speed: '72 km/h',
    viaductKm: 'CR-12.8',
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
    kicker: 'Round Winner: Chennai (-6.2 years less delay)',
    routeText: 'STAGE 03: SCHEDULE INTEGRITY & DELAYS',
    speed: '65 km/h',
    viaductKm: 'DL-20.0',
    verdict: 'Neither city met original targets, but Chennai stayed closer to its promised timeline.',
    blr: {
      headline: '20.0 years total delay',
      sub: '240 corridor-months of slipped targets',
      points: [
        { label: 'Delayed Corridors', val: '5 of 7 corridors', highlight: false },
        { label: 'Avg Corridor Delay', val: '48 months', highlight: false },
        { label: 'Worst Single Slip', val: '72 mo (Green Ext)', highlight: false },
        { label: 'Pending Phase 2', val: 'Yellow Line lagging', highlight: false },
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
  const [activeChapter, setActiveChapter] = useState(0);
  const containerRef = useRef(null);
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      
      // Calculate how far through the container we have scrolled
      const totalDist = rect.height - windowHeight;
      if (totalDist > 0) {
        const scrolled = -rect.top;
        const progress = Math.min(1, Math.max(0, scrolled / totalDist));
        setScrollRatio(progress);
        
        // Map progress to 3 chapters
        if (progress < 0.33) {
          setActiveChapter(0);
        } else if (progress < 0.67) {
          setActiveChapter(1);
        } else {
          setActiveChapter(2);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const cur = CHAPTERS[activeChapter];

  return (
    <section
      id="central-journey"
      ref={containerRef}
      className="relative bg-slate-50 border-b border-slate-200 py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
            Interactive Visual Comparison
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-normal text-slate-900 tracking-tight mt-2">
            The Three Decisive Battles
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 font-normal">
            Scroll to traverse the central viaduct track and compare how both systems perform across Scale, Cost, and Deadlines.
          </p>

          {/* Chapter Navigation Tabs */}
          <div className="mt-6 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-xs">
            {CHAPTERS.map((ch, idx) => {
              const isActive = activeChapter === idx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChapter(idx)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="opacity-60 mr-1.5">{ch.number}</span>
                  {ch.title.split('&')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>

        {/* ============================================================ */}
        {/* THE CENTRAL METRO STAGE */}
        {/* ============================================================ */}
        <div className="relative">
          {/* Central Track Spine Backdrop (Subtle) */}
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-32 pointer-events-none opacity-30 hidden lg:block"
            aria-hidden="true"
          >
            <div className="h-full w-full border-x border-dashed border-slate-300 bg-[repeating-linear-gradient(0deg,#e2e8f0,#e2e8f0_2px,transparent_2px,transparent_24px)]" />
          </div>

          {/* 3-Column Layout: BLR Left, Metro Center, MAA Right */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_minmax(420px,560px)_1fr] items-center gap-6 lg:gap-8">
            
            {/* ======================================================== */}
            {/* LEFT: BENGALURU DATA CARD */}
            {/* ======================================================== */}
            <div className="order-2 lg:order-1">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-[var(--blr)]" />

                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-fig font-bold text-xs text-[var(--blr)]">
                      BLR · NAMMA METRO
                    </span>
                  </div>
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded text-white"
                    style={{ background: cur.blr.tagColor }}
                  >
                    {cur.blr.tag}
                  </span>
                </div>

                <div className="mt-4">
                  <h3 className="font-fig text-2xl sm:text-3xl font-bold text-slate-900">
                    {cur.blr.headline}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {cur.blr.sub}
                  </p>
                </div>

                <div className="mt-6 space-y-3">
                  {cur.blr.points.map((pt, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50"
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

            {/* ======================================================== */}
            {/* CENTER: THE BIG GENERATED METRO PHOTO WITH MOTION */}
            {/* ======================================================== */}
            <div className="order-1 lg:order-2">
              <div className="relative rounded-3xl overflow-hidden border-2 border-slate-300 bg-slate-900 shadow-xl group transition-all duration-500">
                {/* Visual Telemetry Header Overlay */}
                <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 py-3 text-[11px] font-mono text-white/90">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    <span className="font-bold tracking-wider">{cur.routeText}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span>{cur.viaductKm}</span>
                    <span className="text-amber-400 font-bold">{cur.speed}</span>
                  </div>
                </div>

                {/* THE GENERATED PHOTO */}
                <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden">
                  <img
                    src="/assets/cinematic_metro_center.jpg"
                    alt="Cinematic aerodynamic metro train traveling on an elevated viaduct in morning sunlight"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out"
                    style={{
                      transform: `scale(${1 + scrollRatio * 0.08}) translateY(${(scrollRatio - 0.5) * -12}px)`,
                    }}
                  />
                  {/* Subtle lighting vignette and bottom gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Telemetry Footer Overlay on Photo */}
                <div className="absolute bottom-0 inset-x-0 z-20 p-4 sm:p-5 text-white">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-300 font-medium">Battle Verdict:</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      750V DC / 25kV AC · Elevated Viaduct
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-bold text-white tracking-tight leading-snug">
                    {cur.verdict}
                  </p>
                </div>
              </div>
            </div>

            {/* ======================================================== */}
            {/* RIGHT: CHENNAI DATA CARD */}
            {/* ======================================================== */}
            <div className="order-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-2 h-full bg-[var(--maa)]" />

                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded text-white"
                    style={{ background: cur.maa.tagColor }}
                  >
                    {cur.maa.tag}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-fig font-bold text-xs text-[var(--maa)]">
                      MAA · CHENNAI METRO
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <h3 className="font-fig text-2xl sm:text-3xl font-bold text-slate-900">
                    {cur.maa.headline}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {cur.maa.sub}
                  </p>
                </div>

                <div className="mt-6 space-y-3">
                  {cur.maa.points.map((pt, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50"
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

          </div>
        </div>

        {/* Active Stage Indicator Progress Bar */}
        <div className="mt-12 max-w-xl mx-auto flex items-center justify-between gap-3 text-xs text-slate-500 font-medium">
          <span className="font-bold text-slate-700">Journey Progress</span>
          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-slate-900 rounded-full transition-all duration-300"
              style={{ width: `${((activeChapter + 1) / CHAPTERS.length) * 100}%` }}
            />
          </div>
          <span className="font-fig font-bold text-slate-900">
            {activeChapter + 1} of {CHAPTERS.length}
          </span>
        </div>
      </div>
    </section>
  );
}
