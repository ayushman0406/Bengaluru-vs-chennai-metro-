import { useEffect, useRef, useState } from 'react';
import { SCORE } from '../data/overview.js';
import { useActiveSection } from '../lib/hooks.js';
import ThemeToggle from './ThemeToggle.jsx';

export const LINKS = [
  { id: 'scorecard', label: 'Score' },
  { id: 'central-journey', label: 'Battles' },
  { id: 'cost', label: 'Cost' },
  { id: 'delays', label: 'Delays' },
  { id: 'corridors', label: 'Corridors' },
  { id: 'timeline', label: 'Openings' },
  { id: 'sources', label: 'Sources' },
];
const IDS = LINKS.map((l) => l.id);

export default function Nav() {
  const active = useActiveSection(IDS);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const first = menuRef.current?.querySelector('a');
    first?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      // Keep focus inside the open menu (plus its toggle button).
      const items = [buttonRef.current, ...menuRef.current.querySelectorAll('a')];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <nav aria-label="Sections" className="fixed inset-x-0 top-0 z-50 border-b border-line bg-page/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <a href="#scorecard" className="group flex shrink-0 items-center gap-2.5">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <circle cx="7" cy="11" r="5" fill="var(--blr)" />
            <circle cx="15" cy="11" r="5" fill="var(--maa)" opacity="0.85" />
          </svg>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-[15px] font-semibold text-ink">Metro Scorecard</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">Bengaluru vs Chennai</span>
          </span>
        </a>

        <div className="hidden items-center gap-0.5 rounded-full border border-line bg-panel p-1 lg:flex">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              aria-current={active === l.id ? 'location' : undefined}
              className={`btn-tactile rounded-full px-3.5 py-1 text-[13px] font-medium ${
                active === l.id ? 'bg-ink text-page' : 'text-ink-body hover:text-ink'
              }`}
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <a
            href="#scorecard"
            className="btn-tactile hidden items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 font-fig text-[13px] sm:flex"
            aria-label={`Score: Bengaluru ${SCORE.blr}, Chennai ${SCORE.maa}`}
          >
            <span className="text-blr">BLR {SCORE.blr}</span>
            <span className="text-muted">–</span>
            <span className="text-maa">{SCORE.maa} MAA</span>
          </a>
          <ThemeToggle />
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="btn-tactile flex h-8 w-8 items-center justify-center rounded-full border border-line bg-panel text-ink lg:hidden"
            aria-label={open ? 'Close section menu' : 'Open section menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Reading progress, driven by --scroll with no React state. */}
      <div
        className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-ink/70"
        style={{ transform: 'scaleX(var(--scroll))' }}
        aria-hidden="true"
      />

      {open && (
        <div id="mobile-menu" ref={menuRef} className="border-t border-line bg-page px-4 py-3 lg:hidden">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={() => setOpen(false)}
              aria-current={active === l.id ? 'location' : undefined}
              className={`block rounded-lg px-3 py-2.5 text-[15px] font-medium ${
                active === l.id ? 'bg-panel-elevated text-ink' : 'text-ink-body hover:bg-panel-elevated'
              }`}
            >
              {l.label}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}
