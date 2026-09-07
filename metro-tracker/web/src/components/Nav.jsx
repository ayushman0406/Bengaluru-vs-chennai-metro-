import { useState } from 'react';
import { SCORE, UPDATED_LABEL } from '../data/overview.js';
import { useScrollProgress } from '../lib/hooks.js';

const LINKS = [
  { id: 'duel', label: 'Scorecard' },
  { id: 'cost', label: 'Cost Waste' },
  { id: 'delays', label: 'Delays' },
  { id: 'timeline', label: 'Track Opened' },
  { id: 'corridors', label: 'Corridors' },
  { id: 'sources', label: 'Audit & Sources' },
];

export default function Nav() {
  const { progress, active } = useScrollProgress();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="fixed inset-x-0 top-0 z-50 border-b border-slate-200 bg-white/92 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        {/* Brand / Masthead identifier */}
        <a href="#top" className="group flex shrink-0 items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 group-hover:border-slate-400 transition-colors">
            <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true">
              <path
                d="M1 16 L7 2 L13 16"
                fill="none"
                stroke="url(#nav-rail)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient id="nav-rail" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#EA580C" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[13px] font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
              Metro Progress Tracker
            </span>
            <span className="text-[10px] font-medium tracking-widest uppercase text-slate-500">
              Bengaluru <span className="text-[var(--over)] font-bold">vs</span> Chennai
            </span>
          </div>
        </a>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100/80 p-1">
          {LINKS.map((l) => {
            const isActive = active === l.id;
            return (
              <a
                key={l.id}
                href={`#${l.id}`}
                className={`btn-tactile rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                {l.label}
              </a>
            );
          })}
        </div>

        {/* Right Telemetry & Score */}
        <div className="flex items-center gap-3">
          {/* Scoreboard pill */}
          <a
            href="#duel"
            className="btn-tactile flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold shadow-xs hover:border-slate-300 hover:bg-slate-100"
            title="Jump to Head-to-Head Scorecard"
          >
            <span className="flex items-center gap-1 font-fig text-[var(--blr)] font-bold">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--blr)]" />
              BLR {SCORE.blr}
            </span>
            <span className="text-slate-400 font-normal">:</span>
            <span className="flex items-center gap-1 font-fig text-[var(--maa)] font-bold">
              {SCORE.maa} MAA
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--maa)]" />
            </span>
          </a>

          {/* Mobile hamburger button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="btn-tactile md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/98 px-4 py-3 shadow-xl animate-in slide-in-from-top-2">
          <div className="grid grid-cols-2 gap-2">
            {LINKS.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  active === l.id
                    ? 'bg-slate-100 text-slate-900 font-bold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {l.label}
              </a>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <span>Verified Public Data</span>
            <span>{UPDATED_LABEL}</span>
          </div>
        </div>
      )}

      {/* Reading Progress Bar with duel city gradient */}
      <div className="h-[2px] w-full bg-slate-100" aria-hidden="true">
        <div
          className="h-full bg-gradient-to-r from-[var(--blr)] via-blue-400 to-[var(--maa)] transition-all duration-150"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </nav>
  );
}
