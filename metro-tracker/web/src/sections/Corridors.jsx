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
      className={`spotlight-card hairline-card bg-panel border border-line rounded-xl p-4 transition-all duration-200 ${
        isBLR
          ? 'hover:border-blr/50 hover:shadow-xs'
          : 'hover:border-maa/50 hover:shadow-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <LineDot name={c.name} size="md" />
          <div>
            <h4 className="font-bold text-ink tracking-tight">{c.name}</h4>
            <p className="text-[11px] text-muted">
              {isBLR ? 'Namma Metro' : 'Chennai Metro'} · {c.phase}
            </p>
          </div>
        </div>
        <Badge tone={c.status === 'Open' ? 'ok' : 'neutral'}>
          {c.status}
        </Badge>
      </div>

      <p className="mt-2 text-xs text-ink-body font-medium">{c.terminals}</p>

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-panel-elevated p-2.5 text-xs font-fig border border-line">
        <div>
          <span className="block text-[10px] uppercase font-bold text-muted">Planned Route</span>
          <span className="text-ink font-bold">
            {c.plannedKm != null ? `${c.plannedKm} km` : fig(null)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] uppercase font-bold text-muted">Stations</span>
          <span className="text-ink font-bold">{fig(c.plannedStations)}</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase font-bold text-muted">Promised Date</span>
          <span className="text-ink-body font-medium">{monthLabel(c.original)}</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase font-bold text-muted">
            {c.opened ? 'Opened Date' : 'Now Expected'}
          </span>
          <span className={c.opened ? 'text-ink font-bold' : 'text-over font-bold'}>
            {monthLabel(c.opened || c.expected)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between pt-2 border-t border-line text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-muted">Delay:</span>
          {c.delayLabel ? (
            <span className="font-fig font-bold text-late">+{c.delayLabel}</span>
          ) : (
            <span className="italic text-muted">{fig(null)}</span>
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
    <section id="corridors-data" className="px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeader
        kicker="The Complete Public Record"
        title="Every Corridor on Both Networks"
        lede="Curated baseline metrics cross-referenced with daily official scrapers. Where a scraped disclosure conflicts with the baseline, an audit marker flags the discrepancy — government numbers are never quietly smoothed over."
      />

      <div className="mx-auto mt-12 max-w-7xl">
        {/* Search & Filter Toolbar */}
        <div className="hairline-card bg-panel border border-line rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative min-w-[240px] flex-1 max-w-md">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs">
                🔍
              </span>
              <input
                type="text"
                placeholder="Search line, terminal, or phase..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-line bg-panel-elevated py-2 pl-8 pr-3 text-xs text-ink placeholder:text-muted focus:border-line-strong focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-ink-body font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              {/* City Filter */}
              <div className="flex items-center gap-1 rounded-full border border-line bg-panel-elevated p-1">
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
                        ? 'bg-panel text-ink shadow-xs border border-line'
                        : 'text-ink-body hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 rounded-full border border-line bg-panel-elevated p-1">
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
                        ? 'bg-panel text-ink shadow-xs border border-line'
                        : 'text-ink-body hover:text-ink'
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
        <div className="mt-4 flex items-center justify-between px-1 text-xs text-muted font-medium">
          <span>Showing {filteredRows.length} of {CORRIDORS.length} corridors</span>
          <span className="italic">Values showing "Not yet announced" denote unconfirmed public disclosures</span>
        </div>

        {/* Desktop Pro Table */}
        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-line bg-panel shadow-sm md:block">
          <table className="min-w-full text-left">
            <thead className="sticky top-0 z-10 bg-panel-elevated text-[11px] font-bold uppercase tracking-wider text-ink-body border-b border-line">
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
            <tbody className="divide-y divide-line text-xs">
              {filteredRows.map((c) => {
                const isBLR = c.metro === 'BLR';
                return (
                  <tr key={c.id} className="hover:bg-panel-elevated/70 transition-colors">
                    <td className="px-4 py-3.5 font-medium text-ink">
                      <div className="flex items-center gap-2.5">
                        <LineDot name={c.name} />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] font-bold ${isBLR ? 'text-blr' : 'text-maa'}`}>
                              {c.metro}
                            </span>
                            <span className="font-bold text-ink">{c.name}</span>
                          </div>
                          <span className="block text-[11px] text-muted">{c.terminals}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink-body font-medium">{c.phase}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={c.status === 'Open' ? 'ok' : 'neutral'}>
                        {c.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 font-fig text-ink-body font-semibold">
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
                    <td className="px-4 py-3.5 font-fig text-ink-body font-semibold">
                      <span className="inline-flex items-center">
                        {fig(c.plannedStations)}
                        {c.scrape?.some((s) => s.field === 'stations') && (
                          <SourceDiscrepancyBadge
                            items={c.scrape.filter((s) => s.field === 'stations')}
                          />
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-body font-fig font-medium">{monthLabel(c.original)}</td>
                    <td className="px-4 py-3.5 font-fig font-bold">
                      <span className={c.opened ? 'text-ink' : 'text-over'}>
                        {monthLabel(c.opened || c.expected)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-fig">
                      {c.delayLabel ? (
                        <span className="font-bold text-late">+{c.delayLabel}</span>
                      ) : (
                        <span className="italic text-muted">{fig(null)}</span>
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
