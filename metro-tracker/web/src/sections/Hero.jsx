import { CITIES, COMBINED, SCORE, UPDATED_LABEL } from '../data/overview.js';
import CentralMetroTrain from '../components/CentralMetroTrain.jsx';
import { Badge } from '../components/ui.jsx';
import { useMouseGlow } from '../lib/useMouseGlow.js';

function CityDossier({ city }) {
  const isBLR = city.code === 'BLR';
  const { ref, onMouseMove } = useMouseGlow();
  const accentColor = isBLR ? 'var(--blr)' : 'var(--maa)';
  const borderHighlight = isBLR ? 'rgba(37, 99, 235, 0.35)' : 'rgba(234, 88, 12, 0.35)';
  const glowShadow = isBLR
    ? '0 10px 30px -5px rgba(37, 99, 235, 0.08)'
    : '0 10px 30px -5px rgba(234, 88, 12, 0.08)';

  const deliveredPct = ((city.openKm / city.sanctionedKm) * 100).toFixed(1);

  return (
    <article
      ref={ref}
      onMouseMove={onMouseMove}
      className="spotlight-card relative overflow-hidden bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 group transition-all duration-300"
      style={{
        boxShadow: glowShadow,
        borderColor: borderHighlight,
      }}
    >
      {/* City identity banner */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-bold font-fig text-sm shadow-sm transition-transform group-hover:scale-105"
            style={{
              background: `linear-gradient(135deg, ${city.color} 0%, ${city.fill} 100%)`,
              color: '#ffffff',
            }}
          >
            {city.code}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">{city.name}</h2>
              <Badge tone={isBLR ? 'blr' : 'maa'}>
                {isBLR ? 'Leader on Scale' : 'Leader on Discipline'}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {city.system} · <span className="text-slate-800 font-semibold">{city.agency}</span>
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="font-fig text-sm font-bold text-rose-600">
            {city.lateCorridors} of {city.totalCorridors}
          </span>
          <p className="text-[11px] text-slate-500 font-medium">corridors delayed</p>
        </div>
      </div>

      {/* Primary discipline metrics */}
      <div className="relative z-10 mt-6 grid grid-cols-2 gap-4 sm:gap-6">
        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 transition-colors hover:border-amber-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cost Escalation</span>
            {city.worse.overrun && (
              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-700">
                Higher Overrun
              </span>
            )}
          </div>
          <p className="font-fig mt-2 text-2xl font-bold leading-none text-amber-700 sm:text-3xl">
            <span className="text-lg font-normal text-amber-600 mr-0.5">₹</span>
            {city.overrunCr.toLocaleString('en-IN')}
            <span className="text-xs font-normal text-slate-500 ml-1">cr</span>
          </p>
          <p className="mt-2 text-xs font-medium text-slate-600">
            +{city.overrunPct}% <span className="text-slate-400 font-normal">over sanction</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 transition-colors hover:border-rose-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Delay</span>
            {city.worse.delay && (
              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-700">
                Longer Delay
              </span>
            )}
          </div>
          <p className="font-fig mt-2 text-2xl font-bold leading-none text-rose-600 sm:text-3xl">
            {city.yearsLate.toFixed(1)}
            <span className="text-xs font-normal text-slate-500 ml-1">years</span>
          </p>
          <p className="mt-2 text-xs font-medium text-slate-600">
            {city.delayMonths} <span className="text-slate-400 font-normal">corridor-months</span>
          </p>
        </div>
      </div>

      {/* Network delivery progress */}
      <div className="relative z-10 mt-6 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-semibold text-slate-700">Sanctioned Network Built</span>
          <span className="font-fig font-bold text-slate-900">
            {deliveredPct}% <span className="text-slate-500 font-normal">({city.openKm} of {city.sanctionedKm} km)</span>
          </span>
        </div>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 border border-slate-200">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${deliveredPct}%`,
              background: `linear-gradient(90deg, ${city.color} 0%, ${city.fill} 100%)`,
            }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 font-medium">
          <span>{city.stations} active stations</span>
          <span>₹{city.costPerKm} cr / km</span>
        </div>
      </div>
    </article>
  );
}

export default function Hero() {
  return (
    <header id="top" className="relative min-h-[96svh] overflow-hidden pt-28 pb-16 bg-gradient-to-b from-white via-slate-50 to-white">
      {/* Subtle Blueprint Rail Pattern Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: 'radial-gradient(#e2e8f0 1.5px, transparent 1.5px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6">
        {/* Editorial investigation flag */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700 shadow-xs">
            <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            Independent Civic Transport Audit
          </span>
          <span className="text-xs text-slate-500 font-medium">
            Verified from BMRCL & CMRL disclosures · {UPDATED_LABEL}
          </span>
        </div>

        {/* Monumental Headline */}
        <div className="mt-7 mx-auto max-w-4xl text-center">
          <h1 className="font-display text-4xl font-normal leading-[1.12] text-slate-900 sm:text-5xl md:text-[3.65rem] md:leading-[1.06] tracking-tight">
            Neither city is winning.{' '}
            <span className="block mt-2 text-slate-700">
              <span className="font-fig text-rose-600 font-bold">
                33.8 years
              </span>{' '}
              late.{' '}
              <span className="font-fig text-amber-700 font-bold">
                ₹31,200 crore
              </span>{' '}
              over budget.
            </span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl mx-auto">
            A public record comparison scoring <strong>Namma Metro (Bengaluru)</strong> against{' '}
            <strong>Chennai Metro</strong> across 8 rounds of delivery and financial discipline.
            Bengaluru builds more; Chennai wastes less.
          </p>
        </div>

        {/* The Huge Central Metro Train Feature */}
        <div className="mt-8">
          <CentralMetroTrain activeSection="hero" />
        </div>

        {/* Split City Dossiers flanking the train */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <CityDossier city={CITIES.BLR} />
          <CityDossier city={CITIES.MAA} />
        </div>

        {/* Telemetry Summary Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white/95 px-6 py-4 shadow-sm backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm">
            <span className="flex items-center gap-2 font-bold text-slate-900">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-xs" />
              Current Standings:
              <strong className="font-fig font-extrabold text-base">
                <span className="text-[var(--blr)]">BLR {SCORE.blr}</span>
                <span className="text-slate-400 mx-1.5">–</span>
                <span className="text-[var(--maa)]">{SCORE.maa} MAA</span>
              </strong>
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="text-slate-600 font-medium">
              {COMBINED.opened24mKm} km delivered across both cities in the last 24 months
            </span>
          </div>

          <a
            href="#duel"
            className="btn-tactile inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800"
          >
            <span>See the 8-round breakdown</span>
            <span className="text-sm">↓</span>
          </a>
        </div>
      </div>
    </header>
  );
}
