import { useState } from 'react';
import { CITIES, COMBINED, PHASES } from '../data/overview.js';
import { Badge, Reveal, SectionHeader } from '../components/ui.jsx';
import { useMouseGlow } from '../lib/useMouseGlow.js';

function LedgerCard({ kicker, badgeText, badgeTone, value, unit, lede, isHighlight }) {
  const { ref, onMouseMove } = useMouseGlow();

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card hairline-card p-6 bg-panel border rounded-xl transition-all duration-300 ${
        isHighlight
          ? 'border-over/50 bg-over/10 shadow-sm'
          : 'border-line hover:border-line-strong shadow-xs'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`kicker text-[11px] font-bold ${isHighlight ? 'text-over' : 'text-muted'}`}>
          {kicker}
        </span>
        <Badge tone={badgeTone}>{badgeText}</Badge>
      </div>
      <p
        className={`font-fig mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight ${
          isHighlight
            ? 'text-over'
            : 'text-ink'
        }`}
      >
        {value}{' '}
        <span
          className={`text-base font-normal ${
            isHighlight ? 'text-over' : 'text-muted'
          }`}
        >
          {unit}
        </span>
      </p>
      <p
        className={`mt-2 text-xs leading-relaxed ${
          isHighlight ? 'text-over font-medium' : 'text-ink-body'
        }`}
      >
        {lede}
      </p>
    </div>
  );
}

function PhaseRow({ p, maxCurrent }) {
  const { ref, onMouseMove } = useMouseGlow();
  const [isHovered, setIsHovered] = useState(false);
  const isBLR = p.metro === 'BLR';
  const color = isBLR ? CITIES.BLR.fill : CITIES.MAA.fill;
  const sancW = (p.sanctionedCr / maxCurrent) * 100;
  const overW = ((p.currentCr - p.sanctionedCr) / maxCurrent) * 100;
  const hasOverrun = p.overrunPct !== null && p.overrunPct > 0;

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`spotlight-card hairline-card bg-panel p-4 sm:p-5 border rounded-xl transition-all duration-200 ${
        isHovered
          ? isBLR
            ? 'border-blr/50 shadow-sm'
            : 'border-maa/50 shadow-sm'
          : 'border-line hover:border-line-strong'
      }`}
    >
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              background: isBLR ? 'var(--blr)' : 'var(--maa)',
            }}
          />
          <h4 className="text-sm sm:text-base font-bold text-ink">
            <span className={isBLR ? 'text-blr' : 'text-maa'}>{p.metro}</span> · {p.name}
          </h4>
          <span className="rounded bg-panel-elevated px-2 py-0.5 text-[11px] font-fig font-semibold text-ink-body">
            {p.km} km
          </span>
        </div>
        <div className="text-right">
          <span className="font-fig text-sm sm:text-base font-extrabold text-ink">
            ₹{p.currentCr.toLocaleString('en-IN')} cr
          </span>
          {hasOverrun && (
            <span className="ml-2 font-fig font-bold text-over bg-over/10 px-1.5 py-0.5 rounded border border-over/25">
              +{p.overrunPct}%
            </span>
          )}
        </div>
      </div>

      {/* Visual Budget Progress Bar */}
      <div className="relative flex h-3.5 w-full overflow-hidden rounded-md bg-panel-elevated border border-line">
        {/* Sanctioned Bar */}
        <div
          className="h-full bg-line-strong transition-all duration-500"
          style={{ width: `${sancW}%` }}
          title={`Sanctioned: ₹${p.sanctionedCr.toLocaleString('en-IN')} cr (${p.sanctionedYear})`}
        />
        {/* Overrun Overhang Bar */}
        {overW > 0 && (
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${overW}%`,
              background: `linear-gradient(90deg, ${color} 0%, var(--over) 100%)`,
            }}
            title={`Cost Escalation: +₹${(p.currentCr - p.sanctionedCr).toLocaleString('en-IN')} cr`}
          />
        )}
      </div>

      {/* Context and Year Footnote */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p className="leading-relaxed text-ink-body">{p.note}</p>
        <div className="flex items-center gap-3 shrink-0 text-[11px] font-fig font-medium">
          <span>Sanctioned: ₹{p.sanctionedCr.toLocaleString('en-IN')} cr ({p.sanctionedYear})</span>
          <span>·</span>
          <span className="text-ink-body font-bold">₹{p.costPerKm} cr/km</span>
        </div>
      </div>
    </div>
  );
}

export default function Cost() {
  const [sortMode, setSortMode] = useState('overrun');

  const sortedPhases = [...PHASES].sort((a, b) => {
    if (sortMode === 'overrun') {
      return (b.overrunPct ?? -1) - (a.overrunPct ?? -1);
    }
    if (sortMode === 'cost') {
      return b.currentCr - a.currentCr;
    }
    if (sortMode === 'costPerKm') {
      return b.costPerKm - a.costPerKm;
    }
    return b.km - a.km;
  });

  const maxCurrent = Math.max(...PHASES.map((p) => p.currentCr));
  const escalations = PHASES.filter((p) => p.overrunPct !== null);

  return (
    <section id="cost-data" className="px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeader
        kicker="Financial Discipline & Oversight"
        title="Who kept closer to budget"
        lede="Costs are sanctioned per phase, not per line — inventing an arbitrary line-by-line allocation would mean fabricating figures. Below, the solid slate bar represents the sanctioned baseline; the coloured overhang reveals the actual cost escalation."
      />

      {/* 3 Monumental Financial Ledger Cards */}
      <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-3">
        <LedgerCard
          kicker="Sanctioned Baseline"
          badgeText="Cabinet Sanctions"
          badgeTone="neutral"
          value={`₹${COMBINED.sanctionedCrLakh}`}
          unit="lakh cr"
          lede="Initial approved outlay across all 8 sanctioned phases for both cities combined."
          isHighlight={false}
        />

        <LedgerCard
          kicker="Current Approved Cost"
          badgeText="Latest Revisions"
          badgeTone="neutral"
          value={`₹${COMBINED.currentCrLakh}`}
          unit="lakh cr"
          lede="Published revised budgets where disclosures exist; remaining phases at baseline."
          isHighlight={false}
        />

        <LedgerCard
          kicker="Net Escalation So Far"
          badgeText="Taxpayer Overhang"
          badgeTone="over"
          value={`+₹${COMBINED.overrunCr.toLocaleString('en-IN')}`}
          unit="cr"
          lede="+19.5% combined overrun on just the 3 phases that have declared updated costs."
          isHighlight={true}
        />
      </div>

      {/* Interactive Phase Escalation Breakdown */}
      <div className="mx-auto mt-16 max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <h3 className="font-display text-2xl font-normal text-ink">Cost Escalation by Phase</h3>
            <p className="mt-1 text-xs text-muted">
              5 of 8 phases are currently under construction — their eventual cost is still rising.
            </p>
          </div>

          {/* Sort Controls */}
          <div className="flex items-center gap-1.5 rounded-full border border-line bg-panel p-1 shadow-xs">
            <span className="px-2 text-[10px] uppercase font-bold tracking-wider text-muted">Sort:</span>
            {[
              { id: 'overrun', label: 'Overrun %' },
              { id: 'cost', label: 'Total Budget' },
              { id: 'costPerKm', label: '₹ / km' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSortMode(s.id)}
                className={`btn-tactile rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                  sortMode === s.id
                    ? 'bg-ink text-page shadow-xs'
                    : 'text-ink-body hover:text-ink'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Phase List */}
        <div className="mt-6 space-y-4">
          {sortedPhases.map((p, i) => (
            <Reveal key={p.id} delay={i * 25}>
              <PhaseRow p={p} maxCurrent={maxCurrent} />
            </Reveal>
          ))}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-4 rounded-xs bg-line-strong" />
              Sanctioned Baseline
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-4 rounded-xs bg-gradient-to-r from-blr to-over" />
              Published Overrun
            </span>
          </div>
          <span className="italic text-muted">
            Unrevised phases show sanctioned cost only to prevent unverified estimations.
          </span>
        </div>
      </div>

      {/* Deep-Dive Grid: Cost/KM vs Escalation Hotspots */}
      <div className="mx-auto mt-16 grid max-w-5xl gap-8 lg:grid-cols-2">
        {/* Cost per KM Analysis */}
        <div className="hairline-card bg-panel border border-line rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--maa)]" />
            <h4 className="text-base font-bold text-ink">Cost per Kilometre Breakdown</h4>
          </div>
          <p className="mt-1 text-xs text-muted leading-relaxed">
            Approved outlay divided by sanctioned length. Underground corridors require heavy tunnel boring machines and deep box stations, driving Chennai Phase 1 to ₹525 cr/km.
          </p>

          <div className="mt-5 space-y-2.5">
            {[...PHASES]
              .sort((a, b) => b.costPerKm - a.costPerKm)
              .map((p) => {
                const isMax = p.costPerKm >= 500;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-panel-elevated border border-line px-3.5 py-2 text-xs"
                  >
                    <span className="text-ink-body">
                      <strong className={p.metro === 'BLR' ? 'text-blr' : 'text-maa'}>
                        {p.metro}
                      </strong>{' '}
                      · {p.name}
                    </span>
                    <span className={`font-fig font-bold ${isMax ? 'text-over' : 'text-ink'}`}>
                      ₹{p.costPerKm} cr/km
                    </span>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Major Escalation Hotspots */}
        <div className="hairline-card bg-panel border border-line rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--over)]" />
            <h4 className="text-base font-bold text-ink">Where the Capital Actually Leaked</h4>
          </div>
          <p className="mt-1 text-xs text-muted leading-relaxed">
            Corridors with published revised sanctions. 5 phases remain unrevised in public disclosures.
          </p>

          <div className="mt-5 space-y-3.5">
            {escalations.map((p) => (
              <div key={p.id} className="rounded-xl border border-line bg-panel-elevated/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink">
                    {p.metro} · {p.name}
                  </span>
                  <span className="font-fig text-sm font-bold text-over">
                    +{p.overrunPct}% Overrun
                  </span>
                </div>
                <div className="mt-2 text-xs font-fig text-ink-body">
                  <span>₹{p.sanctionedCr.toLocaleString('en-IN')} cr in {p.sanctionedYear}</span>
                  <span className="text-muted mx-2">→</span>
                  <span className="text-ink font-bold">₹{p.currentCr.toLocaleString('en-IN')} cr by {p.currentYear}</span>
                </div>
                <p className="mt-1.5 text-[11px] text-muted leading-relaxed">
                  {p.note}
                  {p.stillRising && (
                    <span className="ml-1 text-over font-semibold">· Expected to rise further</span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
