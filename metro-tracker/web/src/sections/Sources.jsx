import { useState } from 'react';
import { CITIES, CORRIDORS, GAPS, HEADLINES, RULES, SOURCES } from '../data/overview.js';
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
    <section id="sources" className="px-4 py-24 sm:px-6 bg-transparent">
      <SectionHeader
        kicker="Audit Room & Methodology"
        title="Show Your Working"
        lede="Because this tracker holds public mega-projects accountable, every calculation must be checkable. Below is the complete ledger of verification rules, scraped public sources, data discrepancies, and unresolved baseline gaps."
      />

      <div className="mx-auto mt-12 max-w-5xl">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/80 bg-white/80 backdrop-blur-md p-1.5 shadow-sm">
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
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Ground Rules */}
        {activeTab === 'rules' && (
          <div className="hairline-card bg-white border border-slate-200 mt-6 p-6 sm:p-8 rounded-2xl shadow-sm animate-in fade-in duration-200">
            <h3 className="font-display text-xl font-normal text-slate-900">The 6 Immutable Rules</h3>
            <p className="mt-1 text-xs text-slate-500">
              Methodological principles followed to eliminate bias and maintain data integrity.
            </p>
            <div className="mt-6 space-y-4">
              {RULES.map((r, i) => (
                <div key={r} className="flex gap-3.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="font-fig text-sm font-bold text-blue-700 shrink-0">
                    0{i + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-slate-700">{r}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Scraped Sources */}
        {activeTab === 'sources' && (
          <div className="hairline-card bg-white border border-slate-200 mt-6 p-6 sm:p-8 rounded-2xl shadow-sm animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-xl font-normal text-slate-900">Official Scraped Sources</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Daily automated audit fetchers pulling directly from transport ministry portals and agency filings.
                </p>
              </div>
              <Badge tone="ok">8 Endpoints Active</Badge>
            </div>

            <div className="mt-6 divide-y divide-slate-100">
              {SOURCES.map((s) => (
                <div key={s.id} className="py-4.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-fig text-xs font-bold text-slate-500">{s.id}</span>
                        <Badge tone={s.metro === 'BLR' ? 'blr' : 'maa'}>{s.metro}</Badge>
                        <span className="text-xs font-semibold text-slate-900">{s.role}</span>
                      </div>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 block break-all text-xs font-mono text-slate-600 hover:text-blue-700 underline-offset-2 hover:underline"
                      >
                        {s.url}
                      </a>
                    </div>
                    <div className="text-right text-xs">
                      <span className="font-fig text-emerald-700 font-bold">{s.status}</span>
                      <p className="text-[11px] text-slate-500 mt-0.5">{s.detail}</p>
                      <p className="text-[10px] text-slate-400 font-fig mt-0.5">{s.last}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Discrepancies */}
        {activeTab === 'flags' && (
          <div className="hairline-card bg-white border border-slate-200 mt-6 p-6 sm:p-8 rounded-2xl shadow-sm animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-xl font-normal text-slate-900">Discrepancy Audit Log</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Where daily scrapes diverged by &gt;5% from hand-verified sanction baselines.
                </p>
              </div>
              <Badge tone="over">{flags.length} Discrepancies Flagged</Badge>
            </div>

            <div className="mt-6 space-y-3">
              {flags.map((f) => (
                <div
                  key={`${f.name}-${f.field}`}
                  className="rounded-xl border border-amber-200 bg-amber-50/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      <strong className={f.metro === 'BLR' ? 'text-blue-700' : 'text-orange-700'}>
                        {f.metro}
                      </strong>{' '}
                      · {f.name} <span className="text-xs text-slate-500 font-normal">({f.phase})</span>
                    </span>
                    <Badge tone="over">Review Required</Badge>
                  </div>
                  <p className="mt-2 text-xs font-mono text-amber-900">
                    Field <strong className="text-slate-900 font-bold">{f.field}</strong>: Scraped value{' '}
                    <span className="underline decoration-amber-500 font-bold">{f.value ?? 'unavailable'}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{f.note}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Baseline Gaps */}
        {activeTab === 'gaps' && (
          <div className="hairline-card bg-white border border-slate-200 mt-6 p-6 sm:p-8 rounded-2xl shadow-sm animate-in fade-in duration-200">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="font-display text-xl font-normal text-slate-900">Baseline Data Gaps</h3>
              <p className="mt-1 text-xs text-slate-500">
                Corridors where no official document confirmed certain parameters. Rather than guess or approximate, they are preserved as unannounced.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {GAPS.map((g) => (
                <div key={g.name} className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <span className="text-sm font-bold text-slate-900">
                      <strong className={g.metro === 'BLR' ? 'text-blue-700' : 'text-orange-700'}>
                        {g.metro}
                      </strong>{' '}
                      · {g.name}
                    </span>
                    <p className="mt-1 text-xs text-slate-500">
                      Unpublished in RTI/gazettes:{' '}
                      <span className="font-mono text-rose-700 font-bold">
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
          <div className="hairline-card bg-white border border-slate-200 mt-6 p-6 sm:p-8 rounded-2xl shadow-sm animate-in fade-in duration-200">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="font-display text-xl font-normal text-slate-900">Recent Media Signals</h3>
              <p className="mt-1 text-xs text-slate-500">
                Tracked strictly for recency signals and delay announcements. No figures are extracted from press reports.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {HEADLINES.map((h) => (
                <div key={h.title} className="rounded-xl border border-slate-200 bg-slate-50 p-4 hover:border-slate-300 transition-colors">
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-bold text-slate-800 hover:text-blue-600 hover:underline underline-offset-2"
                  >
                    {h.title} ↗
                  </a>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <Badge tone={h.metro === 'BLR' ? 'blr' : 'maa'}>{h.metro}</Badge>
                    <span className="font-medium">{h.outlet}</span>
                    <span>·</span>
                    <span className="font-fig font-medium">{h.date || 'Undated'}</span>
                    {h.signal && (
                      <span className="font-semibold text-rose-700">· Signal: {h.signal}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Colophon & Formal Editorial Footer */}
        <footer className="mt-20 border-t border-slate-200 pt-10 text-xs leading-relaxed text-slate-600">
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                Civic Data Journalism Mandate
              </h4>
              <p className="mt-2 text-slate-600 leading-relaxed">
                An independent public interest research project. Not affiliated with or endorsed by Bangalore Metro Rail Corporation Limited (BMRCL) or Chennai Metro Rail Limited (CMRL). No official agency trademarks or logos are used.
              </p>
              <p className="mt-2 text-slate-600 leading-relaxed">
                Expenditure figures are reported in nominal Indian Rupees and are not inflation-adjusted. Part of every cost escalation reflects systemic capital goods inflation over 10-15 year project lifecycles.
              </p>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                  Scraping & Verification Architecture
                </h4>
                <p className="mt-2 text-slate-600 leading-relaxed">
                  Pages fetched once daily using automated read-only scrapers with descriptive user-agent headers. Curated baseline parameters remain permanently locked in versioned repositories.
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-200 text-[11px] text-slate-500">
                <span>Public Record Tracker · Version 3</span>
                <a href="#top" className="btn-tactile font-semibold text-slate-700 hover:text-slate-900 underline">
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
