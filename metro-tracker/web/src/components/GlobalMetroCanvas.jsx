import { useEffect, useState } from 'react';

export default function GlobalMetroCanvas({ onArrivalComplete }) {
  const [arrived, setArrived] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [speed, setSpeed] = useState(96);
  const [headlights, setHeadlights] = useState(true);

  // 1. Initial Arrival Animation
  useEffect(() => {
    // Decelerate speed from 96 km/h to 0 km/h during arrival
    const interval = setInterval(() => {
      setSpeed((prev) => {
        if (prev <= 0) {
          clearInterval(interval);
          return 0;
        }
        return Math.max(0, prev - 8);
      });
    }, 90);

    const timer = setTimeout(() => {
      setArrived(true);
      setSpeed(0);
      if (onArrivalComplete) onArrivalComplete();
    }, 1400);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [onArrivalComplete]);

  // 2. Scroll-Driven 3D Motion Listener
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

  // Determine active perspective angle based on scroll depth:
  // 0.00 - 0.28: Studio Profile (Scoreboard & Grand Station)
  // 0.28 - 0.65: Curving Viaduct (The 3 Battles)
  // 0.65 - 1.00: Rushing Head-on with Headlights (Milestones & Horizon)
  let activeImage = '/assets/metro_studio_profile.jpg';
  let angleLabel = 'STATION PLATFORM · 3/4 PROFILE';
  let currentSpeed = 0;

  if (arrived) {
    if (scrollRatio < 0.28) {
      activeImage = '/assets/metro_studio_profile.jpg';
      angleLabel = 'TERMINAL PLATFORM · STANDING';
      currentSpeed = Math.round(scrollRatio * 150);
    } else if (scrollRatio < 0.68) {
      activeImage = '/assets/metro_curving_viaduct.jpg';
      angleLabel = 'ELEVATED VIADUCT · DYNAMIC CURVE';
      currentSpeed = Math.round(55 + (scrollRatio - 0.28) * 80);
    } else {
      activeImage = '/assets/metro_rush_in.jpg';
      angleLabel = 'HIGH-SPEED EXPRESS · HEAD-ON';
      currentSpeed = Math.round(75 + (scrollRatio - 0.68) * 45);
    }
  }

  // Smooth continuous 3D transforms calculated from scroll
  const translateX = Math.sin(scrollRatio * Math.PI * 2) * 50;
  const translateY = Math.cos(scrollRatio * Math.PI) * 25 - 10;
  const scale = 1 + Math.sin(scrollRatio * Math.PI) * 0.12;
  const rotateY = (scrollRatio - 0.5) * 16;
  const rotateZ = Math.sin(scrollRatio * Math.PI * 2) * 2;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-gradient-to-b from-white via-slate-100/70 to-slate-200/50"
      aria-hidden="true"
    >
      {/* Subtle Architectural Perspective Grid in Background */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(203, 213, 225, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(203, 213, 225, 0.4) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Rushing Perspective Track Lines */}
      <div className="absolute inset-x-0 bottom-0 h-64 opacity-25">
        <svg
          className="w-full h-full"
          viewBox="0 0 1000 300"
          preserveAspectRatio="none"
        >
          <line x1="450" y1="0" x2="100" y2="300" stroke="#94a3b8" strokeWidth="4" />
          <line x1="550" y1="0" x2="900" y2="300" stroke="#94a3b8" strokeWidth="4" />
          {[...Array(12)].map((_, i) => (
            <line
              key={i}
              x1={420 - i * 28}
              y1={25 * i}
              x2={580 + i * 28}
              y2={25 * i}
              stroke="#cbd5e1"
              strokeWidth="2.5"
            />
          ))}
        </svg>
      </div>

      {/* Headlight ambient beam */}
      {headlights && (
        <div
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-700 pointer-events-none"
          style={{ opacity: arrived ? 0.35 + scrollRatio * 0.4 : 0.8 }}
        >
          <div className="w-[650px] h-[450px] rounded-full bg-[radial-gradient(circle,rgba(219,234,254,0.7)_0%,transparent_70%)] blur-3xl headlight-pulse" />
        </div>
      )}

      {/* ============================================================ */}
      {/* THE 3D METRO TRAIN CENTERPIECE */}
      {/* ============================================================ */}
      <div className="perspective-stage absolute inset-0 flex items-center justify-center">
        <div
          className={`relative w-full max-w-5xl px-4 flex items-center justify-center transition-all duration-500 ease-out ${
            !arrived ? 'animate-metro-arrive' : ''
          }`}
          style={{
            transform: arrived
              ? `perspective(1200px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale}) translateX(${translateX}px) translateY(${translateY}px)`
              : undefined,
          }}
        >
          <img
            src={arrived ? activeImage : '/assets/metro_rush_in.jpg'}
            alt="Interactive 3D centerpiece metro train"
            className="w-full h-auto max-h-[560px] object-contain drop-shadow-[0_30px_45px_rgba(15,23,42,0.22)] transition-opacity duration-700 ease-in-out"
          />

          {/* Ambient Floor Shadow following the train */}
          <div className="absolute -bottom-8 inset-x-24 h-12 rounded-full bg-slate-950/20 blur-2xl pointer-events-none" />
        </div>
      </div>

      {/* Fixed Telemetry HUD in Top Right Corner */}
      <div className="absolute top-16 right-4 sm:right-6 pointer-events-auto flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-1 text-[11px] font-mono shadow-sm backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="font-bold text-slate-700 hidden sm:inline">{angleLabel}</span>
        <span className="text-slate-300 hidden sm:inline">|</span>
        <span className="font-fig font-extrabold text-blue-600">
          {arrived ? currentSpeed : speed} KM/H
        </span>
      </div>
    </div>
  );
}
