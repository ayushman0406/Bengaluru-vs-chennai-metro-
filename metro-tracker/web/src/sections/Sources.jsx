import { useState } from 'react';
import { CITIES, CORRIDORS, GAPS, HEADLINES, RULES, SOURCES } from '../data/overview.js';
import { UNAVAILABLE } from '../lib/format.js';
import { Badge, SectionHeader } from '../components/ui.jsx';

export default function Sources() {
  const [activeTab, setActiveTab] = useState('rules');

  const flags = CORRIDORS.flatMap((c) =>
    (c.scrape || []).map((s) => ({
      metro: c.metro,
      name: c.name,
      phase: c.phase,
      ...s,
    })),
  );

  return (
    <section id="sources-data" className="px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeader
        kicker="Audit Room & Methodology"
        title="Show Your Working"
        lede="Because this tracker holds public mega-projects accountable, every calculation must be checkable. Below is the complete ledger of verification rules, scraped public sources, data discrepancies, and unresolved baseline gaps."
      />

      <div className="mx-auto mt-12 max-w-5xl">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-panel/80 p-1.5 shadow-sm">
          {[
            { id: 'rules', label: 'Ground Rules' },
            { id: 'sources', label: `Scraped Endpoints (${SOURCES.length})` },
            { id: 'flags', label: `Discrepancies (${flags.length})` },
            { id: 'gaps', label: `Baseline Gaps (${GAPS.length})` },
            { id: 'headlines', label: `Press Signals (${HEADLINES.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`btn-tactile rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-all ${
                activeTab === tab.id
                  ? 'bg-ink text-page shadow-xs'
                  : 'text-ink-body hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Ground Rules */}
        {activeTab === 'rules' && (
          <div className="hairline-card bg-panel border border-line mt-6 p-6 sm:p-8 rounded-xl shadow-sm duration-200">
            <h3 className="font-display text-xl font-normal text-ink">The 6 Immutable Rules</h3>
            <p className="mt-1 text-xs text-muted">
              Methodological principles followed to eliminate bias and maintain data integrity.
            </p>
            <div className="mt-6 space-y-4">
              {RULES.map((r, i) => (
                <div key={r} className="flex gap-3.5 rounded-xl border border-line bg-panel-elevated p-4">
                  <span className="font-fig text-sm font-bold text-blr shrink-0">
                    0{i + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-ink-body">{r}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Scraped Sources */}
        {activeTab === 'sources' && (
          <div className="hairline-card bg-panel border border-line mt-6 p-6 sm:p-8 rounded-xl shadow-sm duration-200">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <h3 className="font-display text-xl font-normal text-ink">Official Scraped Sources</h3>
                <p className="mt-1 text-xs text-muted">
                  Daily automated audit fetchers pulling directly from transport ministry portals and agency filings.
                </p>
              </div>
              <Badge tone="ok">8 Endpoints Active</Badge>
            </div>

            <div className="mt-6 divide-y divide-line">
              {SOURCES.map((s) => (
                <div key={s.id} className="py-4.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-fig text-xs font-bold text-muted">{s.id}</span>
                        <Badge tone={s.metro === 'BLR' ? 'blr' : 'maa'}>{s.metro}</Badge>
                        <span className="text-xs font-semibold text-ink">{s.role}</span>
                      </div>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 block break-all text-xs font-mono text-ink-body hover:text-blr underline-offset-2 hover:underline"
                      >
                        {s.url}
                      </a>
                    </div>
                    <div className="text-right text-xs">
                      <span className="font-fig text-ok font-bold">{s.status}</span>
                      <p className="text-[11px] text-muted mt-0.5">{s.detail}</p>
                      <p className="text-[10px] text-muted font-fig mt-0.5">{s.last}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Discrepancies */}
        {activeTab === 'flags' && (
          <div className="hairline-card bg-panel border border-line mt-6 p-6 sm:p-8 rounded-xl shadow-sm duration-200">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <h3 className="font-display text-xl font-normal text-ink">Discrepancy Audit Log</h3>
                <p className="mt-1 text-xs text-muted">
                  Where daily scrapes diverged by &gt;5% from hand-verified sanction baselines.
                </p>
              </div>
              <Badge tone="over">{flags.length} Discrepancies Flagged</Badge>
            </div>

            <div className="mt-6 space-y-3">
              {flags.map((f) => (
                <div
                  key={`${f.name}-${f.field}`}
                  className="rounded-xl border border-over/25 bg-over/10 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-ink text-sm">
                      <strong className={f.metro === 'BLR' ? 'text-blr' : 'text-maa'}>
                        {f.metro}
                      </strong>{' '}
                      · {f.name} <span className="text-xs text-muted font-normal">({f.phase})</span>
                    </span>
                    <Badge tone="over">Review Required</Badge>
                  </div>
                  <p className="mt-2 text-xs font-mono text-over">
                    Field <strong className="text-ink font-bold">{f.field}</strong>: Scraped value{' '}
                    <span className="underline decoration-over font-bold">{f.value ?? UNAVAILABLE}</span>
                  </p>
                  <p className="mt-1 text-xs text-ink-body">{f.note}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Baseline Gaps */}
        {activeTab === 'gaps' && (
          <div className="hairline-card bg-panel border border-line mt-6 p-6 sm:p-8 rounded-xl shadow-sm duration-200">
            <div className="border-b border-line pb-4">
              <h3 className="font-display text-xl font-normal text-ink">Baseline Data Gaps</h3>
              <p className="mt-1 text-xs text-muted">
                Corridors where no official document confirmed certain parameters. Rather than guess or approximate, they are preserved as unannounced.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {GAPS.map((g) => (
                <div key={g.name} className="flex items-start justify-between gap-4 rounded-xl border border-line bg-panel-elevated p-4">
                  <div>
                    <span className="text-sm font-bold text-ink">
                      <strong className={g.metro === 'BLR' ? 'text-blr' : 'text-maa'}>
                        {g.metro}
                      </strong>{' '}
                      · {g.name}
                    </span>
                    <p className="mt-1 text-xs text-muted">
                      Unpublished in RTI/gazettes:{' '}
                      <span className="font-mono text-late font-bold">
                        {g.missing.join(', ')}
                      </span>
                    </p>
                  </div>
                  <Badge tone="neutral">Unannounced</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Headlines */}
        {activeTab === 'headlines' && (
          <div className="hairline-card bg-panel border border-line mt-6 p-6 sm:p-8 rounded-xl shadow-sm duration-200">
            <div className="border-b border-line pb-4">
              <h3 className="font-display text-xl font-normal text-ink">Recent Media Signals</h3>
              <p className="mt-1 text-xs text-muted">
                Tracked strictly for recency signals and delay announcements. No figures are extracted from press reports.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {HEADLINES.map((h) => (
                <div key={h.title} className="rounded-xl border border-line bg-panel-elevated p-4 hover:border-line-strong transition-colors">
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-bold text-ink hover:text-blr hover:underline underline-offset-2"
                  >
                    {h.title} ↗
                  </a>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                    <Badge tone={h.metro === 'BLR' ? 'blr' : 'maa'}>{h.metro}</Badge>
                    <span className="font-medium">{h.outlet}</span>
                    <span>·</span>
                    <span className="font-fig font-medium">{h.date || 'Undated'}</span>
                    {h.signal && (
                      <span className="font-semibold text-late">· Signal: {h.signal}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Colophon & Formal Editorial Footer */}
        <footer className="mt-20 border-t border-line pt-10 text-xs leading-relaxed text-ink-body">
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h4 className="font-bold text-ink uppercase tracking-wider text-[11px]">
                Civic Data Journalism Mandate
              </h4>
              <p className="mt-2 text-ink-body leading-relaxed">
                An independent public interest research project. Not affiliated with or endorsed by Bangalore Metro Rail Corporation Limited (BMRCL) or Chennai Metro Rail Limited (CMRL). No official agency trademarks or logos are used.
              </p>
              <p className="mt-2 text-ink-body leading-relaxed">
                Expenditure figures are reported in nominal Indian Rupees and are not inflation-adjusted. Part of every cost escalation reflects systemic capital goods inflation over 10-15 year project lifecycles.
              </p>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-ink uppercase tracking-wider text-[11px]">
                  Scraping & Verification Architecture
                </h4>
                <p className="mt-2 text-ink-body leading-relaxed">
                  Pages fetched once daily using automated read-only scrapers with descriptive user-agent headers. Curated baseline parameters remain permanently locked in versioned repositories.
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between pt-4 border-t border-line text-[11px] text-muted">
                <span>Public Record Tracker · Version 3</span>
                <a href="#top" className="btn-tactile font-semibold text-ink-body hover:text-ink underline">
                  Back to Top ↑
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}
