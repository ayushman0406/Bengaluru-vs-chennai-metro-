import { useState, useMemo } from 'react';
import { CITIES, CORRIDORS } from '../data/overview.js';
import { Badge, LineDot, SectionHeader, SourceDiscrepancyBadge } from '../components/ui.jsx';
import { fig, monthLabel } from '../lib/format.js';
import { useMouseGlow } from '../lib/useMouseGlow.js';

function CorridorCardMobile({ c }) {
  const { ref, onMouseMove } = useMouseGlow();
  const isBLR = c.metro === 'BLR';
  return (
    <article
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card hairline-card bg-white border border-slate-200 rounded-2xl p-4 transition-all duration-200 ${
        isBLR
          ? 'hover:border-blue-300 hover:shadow-xs'
          : 'hover:border-orange-300 hover:shadow-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <LineDot name={c.name} size="md" />
          <div>
            <h4 className="font-bold text-slate-900 tracking-tight">{c.name}</h4>
            <p className="text-[11px] text-slate-500">
              {isBLR ? 'Namma Metro' : 'Chennai Metro'} · {c.phase}
            </p>
          </div>
        </div>
        <Badge tone={c.status === 'Open' ? 'ok' : 'neutral'}>
          {c.status}
        </Badge>
      </div>

      <p className="mt-2 text-xs text-slate-600 font-medium">{c.terminals}</p>

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs font-fig border border-slate-100">
        <div>
          <span className="block text-[10px] uppercase font-bold text-slate-400">Planned Route</span>
          <span className="text-slate-900 font-bold">
            {c.plannedKm != null ? `${c.plannedKm} km` : fig(null)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] uppercase font-bold text-slate-400">Stations</span>
          <span className="text-slate-900 font-bold">{fig(c.plannedStations)}</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase font-bold text-slate-400">Promised Date</span>
          <span className="text-slate-700 font-medium">{monthLabel(c.original)}</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase font-bold text-slate-400">
            {c.opened ? 'Opened Date' : 'Now Expected'}
          </span>
          <span className={c.opened ? 'text-slate-900 font-bold' : 'text-amber-700 font-bold'}>
            {monthLabel(c.opened || c.expected)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500">Delay:</span>
          {c.delayLabel ? (
            <span className="font-fig font-bold text-rose-600">+{c.delayLabel}</span>
          ) : (
            <span className="italic text-slate-400">{fig(null)}</span>
          )}
        </div>
        {c.scrape?.length ? <SourceDiscrepancyBadge items={c.scrape} note={c.note} /> : null}
      </div>
    </article>
  );
}

export default function Corridors() {
  const [cityFilter, setCityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRows = useMemo(() => {
    return CORRIDORS.filter((c) => {
      if (cityFilter !== 'ALL' && c.metro !== cityFilter) return false;
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'OPEN' && c.status !== 'Open') return false;
        if (statusFilter === 'CONSTRUCTION' && c.status === 'Open') return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = c.name.toLowerCase().includes(q);
        const matchTerminals = c.terminals?.toLowerCase().includes(q);
        const matchPhase = c.phase.toLowerCase().includes(q);
        if (!matchName && !matchTerminals && !matchPhase) return false;
      }
      return true;
    });
  }, [cityFilter, statusFilter, searchQuery]);

  return (
    <section id="corridors" className="px-4 py-24 sm:px-6 bg-white">
      <SectionHeader
        kicker="The Complete Public Record"
        title="Every Corridor on Both Networks"
        lede="Curated baseline metrics cross-referenced with daily official scrapers. Where a scraped disclosure conflicts with the baseline, an audit marker flags the discrepancy — government numbers are never quietly smoothed over."
      />

      <div className="mx-auto mt-12 max-w-7xl">
        {/* Search & Filter Toolbar */}
        <div className="hairline-card bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative min-w-[240px] flex-1 max-w-md">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                🔍
              </span>
              <input
                type="text"
                placeholder="Search line, terminal, or phase..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-slate-400 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              {/* City Filter */}
              <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 p-1">
                {[
                  { id: 'ALL', label: 'All Cities' },
                  { id: 'BLR', label: 'Bengaluru (7)' },
                  { id: 'MAA', label: 'Chennai (6)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCityFilter(f.id)}
                    className={`btn-tactile rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                      cityFilter === f.id
                        ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 p-1">
                {[
                  { id: 'ALL', label: 'All Statuses' },
                  { id: 'OPEN', label: 'Operational' },
                  { id: 'CONSTRUCTION', label: 'Building' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStatusFilter(s.id)}
                    className={`btn-tactile rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                      statusFilter === s.id
                        ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Results Counter */}
        <div className="mt-4 flex items-center justify-between px-1 text-xs text-slate-500 font-medium">
          <span>Showing {filteredRows.length} of {CORRIDORS.length} corridors</span>
          <span className="italic">Values showing "Not yet announced" denote unconfirmed public disclosures</span>
        </div>

        {/* Desktop Pro Table */}
        <div className="mt-3 hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
          <table className="min-w-full text-left">
            <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5">Line / Corridor</th>
                <th className="px-4 py-3.5">Phase</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Planned Route</th>
                <th className="px-4 py-3.5">Stations</th>
                <th className="px-4 py-3.5">Promised</th>
                <th className="px-4 py-3.5">Expected / Opened</th>
                <th className="px-4 py-3.5">Net Delay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredRows.map((c) => {
                const isBLR = c.metro === 'BLR';
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <LineDot name={c.name} />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] font-bold ${isBLR ? 'text-blue-700' : 'text-orange-700'}`}>
                              {c.metro}
                            </span>
                            <span className="font-bold text-slate-900">{c.name}</span>
                          </div>
                          <span className="block text-[11px] text-slate-500">{c.terminals}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">{c.phase}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={c.status === 'Open' ? 'ok' : 'neutral'}>
                        {c.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 font-fig text-slate-700 font-semibold">
                      <span className="inline-flex items-center">
                        {c.plannedKm != null ? `${c.plannedKm} km` : fig(null)}
                        {c.scrape?.some((s) => s.field === 'km') && (
                          <SourceDiscrepancyBadge
                            items={c.scrape.filter((s) => s.field === 'km')}
                            note={c.note}
                          />
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-fig text-slate-700 font-semibold">
                      <span className="inline-flex items-center">
                        {fig(c.plannedStations)}
                        {c.scrape?.some((s) => s.field === 'stations') && (
                          <SourceDiscrepancyBadge
                            items={c.scrape.filter((s) => s.field === 'stations')}
                          />
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-fig font-medium">{monthLabel(c.original)}</td>
                    <td className="px-4 py-3.5 font-fig font-bold">
                      <span className={c.opened ? 'text-slate-900' : 'text-amber-700'}>
                        {monthLabel(c.opened || c.expected)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-fig">
                      {c.delayLabel ? (
                        <span className="font-bold text-rose-600">+{c.delayLabel}</span>
                      ) : (
                        <span className="italic text-slate-400">{fig(null)}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards Stack */}
        <div className="mt-4 space-y-3 md:hidden">
          {filteredRows.map((c) => (
            <CorridorCardMobile key={c.id} c={c} />
          ))}
        </div>
      </div>
    </section>
  );
}
