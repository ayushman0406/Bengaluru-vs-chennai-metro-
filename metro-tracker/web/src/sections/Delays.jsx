import { useState } from 'react';
import { CITIES, CORRIDORS } from '../data/overview.js';
import { Badge, LineDot, Reveal, SectionHeader } from '../components/ui.jsx';
import TimeMachineScrubber from '../components/TimeMachineScrubber.jsx';
import { useMouseGlow } from '../lib/useMouseGlow.js';
import { monthLabel } from '../lib/format.js';

const TODAY = new Date('2026-08-25');

function parseYM(ym) {
  if (!ym) return null;
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1);
}

function parseYMFloat(ym) {
  if (!ym) return null;
  const [y, m] = ym.split('-').map(Number);
  return y + (m - 1) / 12;
}

function GanttMatrix({ scrubberYear }) {
  const rows = CORRIDORS.filter((c) => c.original && (c.opened || c.expected)).map((c) => {
    const start = parseYM(c.original);
    const end = parseYM(c.opened || c.expected);
    const startFloat = parseYMFloat(c.original);
    const endFloat = parseYMFloat(c.opened || c.expected);
    return { ...c, start, end, startFloat, endFloat, running: !c.opened };
  });

  const min = new Date(Math.min(...rows.map((r) => r.start)));
  const max = new Date(Math.max(TODAY, ...rows.map((r) => r.end)));
  const span = max - min || 1;
  const x = (d) => ((d - min) / span) * 100;
  const todayX = x(TODAY);

  const scrubberDate = new Date(
    Math.floor(scrubberYear),
    Math.floor((scrubberYear % 1) * 12),
    1,
  );
  const scrubberX = Math.max(0, Math.min(100, x(scrubberDate)));

  const years = [];
  for (let y = min.getFullYear(); y <= max.getFullYear() + 1; y += 2) {
    years.push({ y, left: x(new Date(y, 0, 1)) });
  }

  return (
    <div className="hairline-card bg-white border border-slate-200 p-5 sm:p-6 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h4 className="text-sm sm:text-base font-bold text-slate-900">
            Corridor Delay Gantt Matrix
          </h4>
          <p className="text-xs text-slate-500">
            Horizontal span represents time elapsed past the originally promised deadline. Bars respond dynamically to the Time Machine scrubber.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="hatch hazard-pulse inline-block h-2.5 w-4 rounded-xs border border-rose-400 bg-rose-500" />
            Still Overrunning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 rounded-xs bg-slate-400" />
            Completed Late
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-0.5 bg-amber-500" />
            Scrubber ({Math.floor(scrubberYear)})
          </span>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <div className="min-w-[680px]">
          {/* Timeline Year Ticks */}
          <div className="relative mb-3 h-5 text-[11px] font-fig text-slate-500 border-b border-slate-100">
            {years.map(({ y, left }) => (
              <span key={y} className="absolute -translate-x-1/2 font-semibold" style={{ left: `${left}%` }}>
                {y}
              </span>
            ))}
          </div>

          {/* Gantt Bar Rows */}
          <div className="relative space-y-2.5 py-1">
            {/* Today Beacon Line */}
            <div
              className="pointer-events-none absolute inset-y-0 w-px border-r-2 border-dashed border-rose-400 z-10"
              style={{ left: `${todayX}%` }}
              title="Today (Aug 2026)"
            />

            {/* Dynamic Time Machine Scrubber Cursor */}
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-500 z-20 transition-all duration-75"
              style={{ left: `${scrubberX}%` }}
            >
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-fig font-bold text-white shadow-xs">
                {Math.floor(scrubberYear)}
              </div>
            </div>

            {rows.map((r) => {
              const left = x(r.start);
              const totalWidth = Math.max(1.8, x(r.end) - left);
              const isBLR = r.metro === 'BLR';
              const fill = isBLR ? CITIES.BLR.fill : CITIES.MAA.fill;

              // Compute reactive delay progress up to scrubberYear
              const hasBreached = scrubberYear >= r.startFloat;
              const isOverrunningAtScrubber =
                hasBreached && (!r.endFloat || scrubberYear < r.endFloat);

              return (
                <div
                  key={r.id}
                  className={`group flex items-center gap-3 rounded-lg py-1 px-2 transition-all ${
                    isOverrunningAtScrubber
                      ? 'bg-rose-50 border-l-3 border-rose-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex w-44 shrink-0 items-center justify-end gap-1.5 truncate text-right text-xs">
                    <span className={`text-[10px] font-bold ${isBLR ? 'text-blue-700' : 'text-orange-700'}`}>
                      {r.metro}
                    </span>
                    <span className="truncate text-slate-700 font-semibold" title={r.name}>
                      {r.name}
                    </span>
                  </div>

                  <div className="relative h-6 flex-1 bg-slate-100 rounded border border-slate-200 overflow-hidden">
                    {/* Full Scheduled Delay Outline */}
                    <div
                      className="absolute top-1 h-4 rounded-xs border border-slate-300 bg-slate-200/60"
                      style={{
                        left: `${left}%`,
                        width: `${totalWidth}%`,
                      }}
                    />

                    {/* Active Delay Fill */}
                    {hasBreached && (
                      <div
                        className={`absolute top-1 h-4 rounded-xs transition-all duration-150 ${
                          isOverrunningAtScrubber
                            ? 'hatch hazard-pulse border border-rose-500'
                            : 'border border-slate-400'
                        }`}
                        style={{
                          left: `${left}%`,
                          width: `${Math.min(
                            totalWidth,
                            Math.max(1.8, ((scrubberDate - r.start) / span) * 100),
                          )}%`,
                          backgroundColor: fill,
                          opacity: isOverrunningAtScrubber ? 1 : 0.8,
                        }}
                        title={`${r.name} (${r.metro}): Promised ${monthLabel(r.original)} → ${
                          r.opened ? 'Opened' : 'Expected'
                        } ${monthLabel(r.opened || r.expected)} (${r.delayLabel} delay)`}
                      />
                    )}
                  </div>

                  <span className="w-16 shrink-0 text-right font-fig text-xs font-bold text-rose-600">
                    +{r.delayMonths}m
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function CorridorDossierCard({ c, scrubberYear }) {
  const { ref, onMouseMove } = useMouseGlow();
  const isBLR = c.metro === 'BLR';
  const isRunning = !c.opened;
  const origFloat = parseYMFloat(c.original);
  const openFloat = parseYMFloat(c.opened);

  let scrubberTag = null;
  if (origFloat && scrubberYear < origFloat) {
    scrubberTag = { text: `On track in ${Math.floor(scrubberYear)}`, tone: 'ok' };
  } else if (origFloat && (!openFloat || scrubberYear < openFloat)) {
    const elapsed = Math.max(1, Math.round((scrubberYear - origFloat) * 12));
    scrubberTag = { text: `Overdue in ${Math.floor(scrubberYear)} (+${elapsed}m)`, tone: 'late' };
  } else if (openFloat && scrubberYear >= openFloat) {
    scrubberTag = { text: `Open by ${Math.floor(scrubberYear)}`, tone: 'neutral' };
  }

  return (
    <article
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card hairline-card bg-white border border-slate-200 rounded-2xl p-5 h-full flex flex-col justify-between transition-all duration-200 ${
        scrubberTag?.tone === 'late'
          ? isBLR
            ? 'hover:border-blue-300 shadow-sm'
            : 'hover:border-orange-300 shadow-sm'
          : 'hover:border-slate-300'
      }`}
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <LineDot name={c.name} size="md" />
            <div>
              <h4 className="font-bold text-slate-900 tracking-tight">{c.name}</h4>
              <span className="text-xs text-slate-500">
                {isBLR ? 'Namma Metro' : 'Chennai Metro'} · {c.phase}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="font-fig text-base sm:text-lg font-bold text-rose-600">
              +{c.delayLabel} late
            </span>
            {isRunning && (
              <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                Still Rising
              </span>
            )}
          </div>
        </div>

        {/* Timeline Date Comparison Pill */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
          <div className="flex items-center justify-between text-slate-600 font-fig">
            <div>
              <span className="block text-[10px] uppercase font-bold text-slate-400">Promised Deadline</span>
              <strong className="text-slate-800 font-bold">{monthLabel(c.original)}</strong>
            </div>
            <span className="text-slate-400">➔</span>
            <div className="text-right">
              <span className="block text-[10px] uppercase font-bold text-slate-400">
                {c.opened ? 'Actual Opening' : 'Now Expected'}
              </span>
              <strong className={c.opened ? 'text-slate-900 font-bold' : 'text-amber-800 font-bold'}>
                {monthLabel(c.opened || c.expected)}
              </strong>
            </div>
          </div>
        </div>

        {/* Dynamic Scrubber State Pill */}
        {scrubberTag && (
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-medium">Status in {Math.floor(scrubberYear)}:</span>
            <Badge tone={scrubberTag.tone}>{scrubberTag.text}</Badge>
          </div>
        )}

        {/* Rationale and Civic Insight */}
        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          {c.note}
        </p>
      </div>

      {/* Footer & Source Link */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <Badge tone={c.status === 'Open' ? 'ok' : 'neutral'}>
          Status: {c.status}
        </Badge>
        <a
          href={c.source}
          target="_blank"
          rel="noreferrer"
          className="btn-tactile font-semibold text-blue-600 hover:text-blue-800 underline-offset-2 hover:underline inline-flex items-center gap-1"
        >
          <span>Audit Source</span>
          <span>↗</span>
        </a>
      </div>
    </article>
  );
}

export default function Delays() {
  const [filter, setFilter] = useState('all');
  const [scrubberYear, setScrubberYear] = useState(2026.65);

  const listed = [...CORRIDORS]
    .filter((c) => c.delayMonths != null)
    .sort((a, b) => b.delayMonths - a.delayMonths);

  const filteredCorridors = listed.filter((c) => {
    if (filter === 'BLR') return c.metro === 'BLR';
    if (filter === 'MAA') return c.metro === 'MAA';
    if (filter === 'running') return !c.opened;
    if (filter === 'severe') return c.delayMonths >= 36;
    return true;
  });

  return (
    <section id="delays" className="px-4 py-24 sm:px-6 bg-white">
      <SectionHeader
        kicker="Schedule Integrity & Deadlines"
        title="Whose Deadlines Mean Anything"
        lede="Each bar begins at the deadline the corridor was originally promised to the public, and stretches to the date it actually opened — or, for those still under construction, the latest expected date. Drag the 15-year Time Machine to see how delay debt accumulated year by year."
      />

      <div className="mx-auto mt-12 max-w-7xl space-y-8">
        {/* Interactive 15-Year Timeline Machine */}
        <TimeMachineScrubber currentYear={scrubberYear} onChange={setScrubberYear} />

        {/* The Matrix Gantt */}
        <GanttMatrix scrubberYear={scrubberYear} />

        {/* Filter Controls Toolbar */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 className="font-display text-2xl font-normal text-slate-900">Corridor Delay Dossiers</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Ranked from worst delay to least. {listed.length} late corridors on public record.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 p-1">
            {[
              { id: 'all', label: 'All Corridors' },
              { id: 'running', label: 'Still Overrunning' },
              { id: 'severe', label: 'Severe (3+ Years Late)' },
              { id: 'BLR', label: 'Bengaluru Only' },
              { id: 'MAA', label: 'Chennai Only' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`btn-tactile rounded-full px-3.5 py-1 text-xs font-semibold cursor-pointer ${
                  filter === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Corridor Cards Grid */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {filteredCorridors.map((c, i) => (
            <Reveal key={c.id} delay={i * 20}>
              <CorridorDossierCard c={c} scrubberYear={scrubberYear} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
