import { useState, useRef, useEffect } from 'react';
import { LINE_COLORS } from '../data/overview.js';
import { useInView } from '../lib/hooks.js';
import { UNAVAILABLE } from '../lib/format.js';
import SplitWords from './SplitWords.jsx';

export function Reveal({ children, className = '', delay = 0 }) {
  const [ref, inView] = useInView();
  return (
    <div
      ref={ref}
      className={`reveal ${inView ? 'in' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export function Badge({ children, tone = 'default', className = '' }) {
  const toneClasses = {
    default: 'bg-panel-elevated text-ink-body border-line',
    blr: 'bg-blr/10 text-blr border-blr/25 font-semibold',
    maa: 'bg-maa/10 text-maa border-maa/25 font-semibold',
    late: 'bg-late/10 text-late border-late/25 font-semibold',
    over: 'bg-over/10 text-over border-over/25 font-semibold',
    ok: 'bg-ok/10 text-ok border-ok/25 font-semibold',
    neutral: 'bg-panel-elevated text-ink-body border-line',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${toneClasses[tone] || toneClasses.default} ${className}`}
    >
      {children}
    </span>
  );
}

export function SectionHeader({ kicker, title, lede, align = 'center' }) {
  const isLeft = align === 'left';
  return (
    <header className={`max-w-4xl ${isLeft ? '' : 'mx-auto text-center'}`}>
      {kicker && (
        <div className={`mb-3.5 flex items-center gap-2 ${isLeft ? '' : 'justify-center'}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--blr)]" aria-hidden="true" />
          <p className="kicker text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
            {kicker}
          </p>
        </div>
      )}
      <h2 className="font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl md:text-[2.85rem] md:leading-[1.14]">
        <SplitWords text={title} />
      </h2>
      {lede && (
        <p className={`lede mt-4.5 text-base sm:text-[1.0625rem] text-ink-body leading-relaxed ${isLeft ? '' : 'mx-auto'}`}>
          {lede}
        </p>
      )}
    </header>
  );
}

export function Stat({ value, unit, label, tone = 'slate', worse = false, caption }) {
  const color =
    tone === 'over'
      ? 'text-[var(--over)]'
      : tone === 'late'
        ? 'text-[var(--late)]'
        : tone === 'blr'
          ? 'text-[var(--blr)]'
          : tone === 'maa'
            ? 'text-[var(--maa)]'
            : 'text-ink';

  return (
    <div>
      <p className={`font-fig text-3xl leading-none tracking-tight sm:text-4xl font-bold ${color}`}>
        {value}
        {unit && <span className="ml-1 text-lg font-normal text-muted">{unit}</span>}
      </p>
      <p className="mt-2 text-sm font-medium text-ink-body">{label}</p>
      {caption && <p className="mt-1 text-xs text-muted">{caption}</p>}
      {worse && (
        <span className="mt-1.5 inline-block rounded bg-late/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--late)] ring-1 ring-inset ring-late/40">
          worse
        </span>
      )}
    </div>
  );
}

export function LineDot({ name, size = 'sm' }) {
  const sizeClasses = size === 'md' ? 'h-3 w-3' : 'h-2.5 w-2.5';
  return (
    <span
      className={`inline-block shrink-0 rounded-full ring-1 ring-line ${sizeClasses}`}
      style={{ background: LINE_COLORS[name] || 'var(--muted)' }}
      aria-hidden="true"
    />
  );
}

export function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-panel px-3.5 py-2.5 text-xs shadow-sm">
      {label && <p className="mb-1.5 font-medium text-muted">{label}</p>}
      <div className="space-y-1">
        {payload.map((p) => (
          <p key={p.dataKey || p.name} className="font-fig flex items-center justify-between gap-3 text-ink">
            <span className="flex items-center gap-1.5 text-ink-body">
              <span className="inline-block h-2 w-2 rounded-full ring-1 ring-line" style={{ background: p.color }} />
              {p.name}:
            </span>
            <span className="font-semibold text-ink">
              {formatter ? formatter(p.value, p) : p.value}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

export function SourceDiscrepancyBadge({ items, note }) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef(null);
  const buttonRef = useRef(null);
  const flags = items || [];

  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!flags.length && !note) return null;
  const n = flags.filter((f) => f.status === 'review').length;

  return (
    <span ref={popoverRef} className="relative inline-flex items-center">
      <button
        ref={buttonRef}
        type="button"
        className="btn-tactile ml-1.5 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-over/10 text-[10px] font-bold text-[var(--over)] ring-1 ring-inset ring-over/40 hover:bg-over/10 cursor-pointer"
        aria-expanded={open}
        aria-label={n ? `${n} scrape discrepancies` : 'Data audit note'}
        onClick={() => setOpen((v) => !v)}
      >
        {n || 'i'}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Source note"
          className="swap-in absolute left-0 top-6 z-40 w-72 rounded-xl border border-line bg-panel p-3.5 text-xs leading-relaxed text-ink-body shadow-sm"
        >
          <div className="mb-2 flex items-center justify-between border-b border-line pb-1.5">
            <span className="font-semibold text-over">Source note</span>
            <button
              type="button"
              aria-label="Close source note"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              className="text-muted hover:text-ink-body font-bold"
            >
              ×
            </button>
          </div>
          {flags.map((f) => (
            <div key={f.field} className="mb-1.5 rounded border border-line bg-panel-elevated p-2">
              <span className="font-mono text-muted">scrape {f.field}:</span>{' '}
              <strong className="text-ink">{f.value ?? UNAVAILABLE}</strong>
              <p className="mt-0.5 text-[11px] text-muted">{f.note}</p>
            </div>
          ))}
          {note && <p className="mt-1.5 text-muted italic">{note}</p>}
        </div>
      )}
    </span>
  );
}
