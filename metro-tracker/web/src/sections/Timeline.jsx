import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CITIES, OPENINGS } from '../data/overview.js';
import { ChartTooltip, LineDot, Reveal, SectionHeader } from '../components/ui.jsx';
import { useMouseGlow } from '../lib/useMouseGlow.js';

const WINDOWS = [
  { id: 24, label: 'Last 24 Months' },
  { id: 60, label: 'Past 5 Years' },
  { id: 120, label: 'Past 10 Years' },
];

const ANCHOR = new Date('2026-08-25');

function monthsBack(n) {
  const out = [];
  const d = new Date(ANCHOR.getFullYear(), ANCHOR.getMonth(), 1);
  for (let i = 0; i < n; i += 1) {
    const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.unshift(stamp);
    d.setMonth(d.getMonth() - 1);
  }
  return out;
}

function inWindow(dateIso, months) {
  const d = new Date(dateIso);
  const start = new Date(ANCHOR);
  start.setMonth(start.getMonth() - months);
  return d >= start && d <= ANCHOR;
}

function CityTimelineCard({ code, totals, since }) {
  const { ref, onMouseMove } = useMouseGlow();
  const isBLR = code === 'BLR';
  const color = isBLR ? 'var(--blr)' : 'var(--maa)';

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card hairline-card bg-white/80 backdrop-blur-xl p-5 sm:p-6 border rounded-2xl transition-all duration-300 shadow-lg ${
        isBLR
          ? 'border-white/80 hover:border-blue-300 shadow-xs'
          : 'border-white/80 hover:border-orange-300 shadow-xs'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500">
          {CITIES[code].name} ({CITIES[code].system})
        </span>
        <span className="text-[11px] font-fig font-medium text-slate-400">Since {since}</span>
      </div>

      <p className="font-fig mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
        {totals[code].km.toFixed(1)}{' '}
        <span className="text-base font-normal text-slate-500">km added</span>
      </p>

      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 font-medium">
        <span>{totals[code].stations} new stations commissioned</span>
        <span className="font-bold font-fig" style={{ color }}>
          {totals[code].km > 0 ? `${totals[code].km.toFixed(1)} km delivered` : '0.0 km (No openings)'}
        </span>
      </div>
    </div>
  );
}

function MilestoneCard({ e }) {
  const { ref, onMouseMove } = useMouseGlow();
  const isBLR = e.metro === 'BLR';

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card bg-white border border-slate-200 rounded-xl p-4 transition-all duration-200 ${
        isBLR
          ? 'hover:border-blue-300 hover:shadow-xs'
          : 'hover:border-orange-300 hover:shadow-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <LineDot name={e.name} />
          <h4 className="text-sm font-bold text-slate-900">{e.name}</h4>
        </div>
        <span className="font-fig text-xs font-bold text-slate-900">
          +{e.km} km
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between text-xs text-slate-500">
        <span className="font-medium">{CITIES[e.metro].name} · {e.line}</span>
        <span className="font-fig font-semibold text-slate-700">{e.date}</span>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        {e.stations} stations added to active service
      </p>
    </div>
  );
}

export default function Timeline() {
  const [months, setMonths] = useState(24);
  const [chartView, setChartView] = useState('cumulative'); // 'cumulative' | 'monthly'

  const events = useMemo(
    () => OPENINGS.filter((o) => inWindow(o.date, months)),
    [months],
  );

  const series = useMemo(() => {
    const keys = monthsBack(months);
    const map = Object.fromEntries(
      keys.map((k) => [k, { month: k, BLR: 0, MAA: 0, BLR_cum: 0, MAA_cum: 0 }]),
    );
    for (const e of events) {
      const k = e.date.slice(0, 7);
      if (map[k]) map[k][e.metro] += e.km;
    }
    let b = 0;
    let m = 0;
    return keys.map((k) => {
      b += map[k].BLR;
      m += map[k].MAA;
      return {
        ...map[k],
        label: k.slice(2),
        BLR_cum: Number(b.toFixed(2)),
        MAA_cum: Number(m.toFixed(2)),
      };
    });
  }, [events, months]);

  const totals = {
    BLR: {
      km: events.filter((e) => e.metro === 'BLR').reduce((s, e) => s + e.km, 0),
      stations: events.filter((e) => e.metro === 'BLR').reduce((s, e) => s + e.stations, 0),
    },
    MAA: {
      km: events.filter((e) => e.metro === 'MAA').reduce((s, e) => s + e.km, 0),
      stations: events.filter((e) => e.metro === 'MAA').reduce((s, e) => s + e.stations, 0),
    },
  };

  const since = series[0]?.month ?? '—';

  return (
    <section id="timeline" className="px-4 py-24 sm:px-6 bg-transparent">
      <SectionHeader
        kicker="Physical Expansion & Momentum"
        title="Who is Actually Laying Track"
        lede="Constructed strictly from recorded corridor-opening ceremonies with verified kilometre figures. A flat horizontal line means zero sections opened in that month — an accurate reflection of project momentum, not missing records."
      />

      <div className="mx-auto mt-12 max-w-5xl">
        {/* Control Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          {/* Time Window Switcher */}
          <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-xs">
            {WINDOWS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setMonths(w.id)}
                className={`btn-tactile rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  months === w.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>

          {/* Chart View Toggle */}
          <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setChartView('cumulative')}
              className={`btn-tactile rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                chartView === 'cumulative'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cumulative Growth Race
            </button>
            <button
              type="button"
              onClick={() => setChartView('monthly')}
              className={`btn-tactile rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                chartView === 'monthly'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Section Spikes
            </button>
          </div>
        </div>

        {/* City Summary Dossiers for this Window */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {['BLR', 'MAA'].map((code) => (
            <CityTimelineCard key={code} code={code} totals={totals} since={since} />
          ))}
        </div>

        {/* The Primary Chart Area */}
        <div className="hairline-card bg-white/80 backdrop-blur-xl border border-white/80 rounded-2xl mt-8 p-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-sm font-bold text-slate-900">
              {chartView === 'cumulative'
                ? 'Cumulative Kilometres Added in Selected Window'
                : 'Kilometres Opened Per Month (Ceremonies)'}
            </h4>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-blue-700">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--blr)]" />
                Bengaluru (Namma Metro)
              </span>
              <span className="flex items-center gap-1.5 text-orange-700">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--maa)]" />
                Chennai Metro
              </span>
            </div>
          </div>

          <div className="mt-6 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'cumulative' ? (
                <AreaChart data={series} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="area-blr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="area-maa" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EA580C" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#EA580C" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v} km`}
                  />
                  <Tooltip content={<ChartTooltip formatter={(v) => `${v} km total`} />} />
                  <Area
                    type="monotone"
                    dataKey="BLR_cum"
                    name="Namma Metro (BLR)"
                    stroke="#2563EB"
                    fill="url(#area-blr)"
                    strokeWidth={2.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="MAA_cum"
                    name="Chennai Metro (MAA)"
                    stroke="#EA580C"
                    fill="url(#area-maa)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              ) : (
                <BarChart data={series} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v} km`}
                  />
                  <Tooltip content={<ChartTooltip formatter={(v) => `${v} km opened`} />} />
                  <Bar
                    dataKey="BLR"
                    name="Namma Metro (BLR)"
                    fill="#2563EB"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="MAA"
                    name="Chennai Metro (MAA)"
                    fill="#EA580C"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Everything that Opened in this Window */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
            <h3 className="font-display text-2xl font-normal text-slate-900">Opening Milestones</h3>
            <span className="text-xs text-slate-500 font-fig font-semibold">
              {events.length} section openings recorded
            </span>
          </div>

          {events.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-500 py-8 border border-dashed border-slate-200 rounded-2xl bg-white">
              No sections opened in either city during this selected window.
            </p>
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {events.map((e, idx) => (
                <Reveal key={`${e.name}-${idx}`} delay={idx * 25}>
                  <MilestoneCard e={e} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
