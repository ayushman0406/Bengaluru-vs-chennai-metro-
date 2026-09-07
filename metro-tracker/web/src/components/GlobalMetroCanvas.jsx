import { useEffect, useState } from 'react';

export default function GlobalMetroCanvas({ onArrivalComplete }) {
  const [arrived, setArrived] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [speed, setSpeed] = useState(110);
  const [headlights, setHeadlights] = useState(true);

  // 1. Automotive Arrival Sequence on First Load
  useEffect(() => {
    // Decelerate speed from 110 km/h to 0 km/h
    const interval = setInterval(() => {
      setSpeed((prev) => {
        if (prev <= 0) {
          clearInterval(interval);
          return 0;
        }
        return Math.max(0, prev - 10);
      });
    }, 80);

    const timer = setTimeout(() => {
      setArrived(true);
      setSpeed(0);
      if (onArrivalComplete) onArrivalComplete();
    }, 1300);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [onArrivalComplete]);

  // 2. Scroll-Driven 3D Turning Listener
  useEffect(() => {
    const handleScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        setScrollRatio(ratio);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Determine active view & turning angle:
  // Page 1 (0.00 - 0.25): 3/4 Showroom Profile
  // Page 2 (0.25 - 0.55): Turns directly Head-on with Crystal Beams
  // Page 3 (0.55 - 0.80): Turns to 3/4 Side Profile (Chassis & Bogies)
  // Page 4 (0.80 - 1.00): Head-on Express
  const isHeadOn = arrived && (scrollRatio >= 0.22 && scrollRatio < 0.58 || scrollRatio >= 0.82);
  const activeImage = isHeadOn
    ? '/assets/indian_metro_headon.jpg'
    : '/assets/indian_metro_automotive.jpg';

  // Smooth continuous 3D transforms calculated from scroll:
  // Train smoothly turns from -15deg -> 0deg -> +15deg -> 0deg
  const rotateY = Math.sin(scrollRatio * Math.PI * 2.5) * 16;
  const rotateZ = Math.sin(scrollRatio * Math.PI * 2) * 1.5;
  const translateY = Math.sin(scrollRatio * Math.PI * 2) * 18;
  const scale = 1.04 + Math.sin(scrollRatio * Math.PI) * 0.08;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-gradient-to-b from-white via-slate-50 to-slate-100"
      aria-hidden="true"
    >
      {/* Automotive Studio Minimalist Grid */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(#cbd5e1 1.2px, transparent 1.2px), linear-gradient(to bottom, transparent 90%, rgba(241,245,249,0.8) 100%)',
          backgroundSize: '32px 32px, 100% 100%',
        }}
      />

      {/* Glossy Polished Floor Horizon Line */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-200/40 via-white/20 to-transparent pointer-events-none" />

      {/* Headlight Atmospheric Glow */}
      {headlights && (
        <div
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-700 pointer-events-none"
          style={{ opacity: isHeadOn ? 0.9 : 0.4 }}
        >
          <div className="w-[750px] h-[480px] rounded-full bg-[radial-gradient(circle,rgba(219,234,254,0.8)_0%,rgba(241,245,249,0.3)_40%,transparent_70%)] blur-3xl headlight-pulse" />
        </div>
      )}

      {/* ============================================================ */}
      {/* THE AUTOMOTIVE-GRADE METRO TRAIN (Bigger & Turning in 3D) */}
      {/* ============================================================ */}
      <div className="perspective-stage absolute inset-0 flex items-center justify-center">
        <div
          className={`relative w-full max-w-6xl px-4 sm:px-8 flex items-center justify-center transition-transform duration-500 ease-out ${
            !arrived ? 'animate-metro-arrive' : ''
          }`}
          style={{
            transform: arrived
              ? `perspective(1200px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale}) translateY(${translateY}px)`
              : undefined,
          }}
        >
          {/* Main Vehicle Image */}
          <img
            src={activeImage}
            alt="Modern Indian rapid transit metro vehicle product showcase"
            className="w-full h-auto max-h-[640px] lg:max-h-[720px] object-contain drop-shadow-[0_35px_50px_rgba(15,23,42,0.25)] transition-all duration-700 ease-in-out"
          />

          {/* Soft Ground Floor Shadow */}
          <div className="absolute -bottom-10 inset-x-12 h-14 rounded-full bg-slate-950/20 blur-3xl pointer-events-none" />
        </div>
      </div>

      {/* Luxury Telemetry HUD (Automotive / Aircraft Product Bar) */}
      <div className="absolute top-16 right-4 sm:right-8 pointer-events-auto flex items-center gap-3 rounded-full border border-white/80 bg-white/70 px-4 py-1.5 text-xs font-mono shadow-sm backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
          <span className="font-bold text-slate-800 tracking-wider">
            {isHeadOn ? 'FRONT BEAM ELEVATION' : 'AERODYNAMIC 3/4 PROFILE'}
          </span>
        </div>
        <span className="text-slate-300">|</span>
        <span className="font-fig font-bold text-slate-900">
          SPEED: <span className="text-blue-600 font-extrabold">{arrived ? Math.round(scrollRatio * 85) : speed}</span> KM/H
        </span>
      </div>

      {/* Bottom Technical Chassis Badge */}
      <div className="absolute bottom-4 left-4 sm:left-8 pointer-events-auto flex items-center gap-3 text-[11px] font-mono text-slate-500 bg-white/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/60">
        <span className="font-semibold text-slate-700">CHASSIS:</span>
        <span>BRUSHED STAINLESS STEEL · 750V DC / 25kV AC · GOA4 READY</span>
      </div>
    </div>
  );
}
