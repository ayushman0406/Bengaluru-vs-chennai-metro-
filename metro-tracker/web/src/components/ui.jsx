import { useState, useRef, useEffect } from 'react';
import { LINE_COLORS } from '../data/overview.js';
import { useInView } from '../lib/hooks.js';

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
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    blr: 'bg-blue-50 text-blue-700 border-blue-200 font-semibold',
    maa: 'bg-orange-50 text-orange-700 border-orange-200 font-semibold',
    late: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    over: 'bg-amber-50 text-amber-800 border-amber-200 font-semibold',
    ok: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold',
    neutral: 'bg-slate-100 text-slate-600 border-slate-200',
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
          <p className="kicker text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {kicker}
          </p>
        </div>
      )}
      <h2 className="font-display text-3xl font-normal tracking-tight text-slate-900 sm:text-4xl md:text-[2.85rem] md:leading-[1.14]">
        {title}
      </h2>
      {lede && (
        <p className={`lede mt-4.5 text-base sm:text-[1.0625rem] text-slate-600 leading-relaxed ${isLeft ? '' : 'mx-auto'}`}>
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
            : 'text-slate-900';

  return (
    <div>
      <p className={`font-fig text-3xl leading-none tracking-tight sm:text-4xl font-bold ${color}`}>
        {value}
        {unit && <span className="ml-1 text-lg font-normal text-slate-500">{unit}</span>}
      </p>
      <p className="mt-2 text-sm font-medium text-slate-700">{label}</p>
      {caption && <p className="mt-1 text-xs text-slate-500">{caption}</p>}
      {worse && (
        <span className="mt-1.5 inline-block rounded bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--late)] ring-1 ring-inset ring-rose-200">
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
      className={`inline-block shrink-0 rounded-full ring-1 ring-black/10 ${sizeClasses}`}
      style={{ background: LINE_COLORS[name] || '#94a3b8' }}
      aria-hidden="true"
    />
  );
}

export function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/98 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
      {label && <p className="mb-1.5 font-medium text-slate-500">{label}</p>}
      <div className="space-y-1">
        {payload.map((p) => (
          <p key={p.dataKey || p.name} className="font-fig flex items-center justify-between gap-3 text-slate-900">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="inline-block h-2 w-2 rounded-full ring-1 ring-black/10" style={{ background: p.color }} />
              {p.name}:
            </span>
            <span className="font-semibold text-slate-900">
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
  const flags = items || [];

  useEffect(() => {
    function handleClickOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  if (!flags.length && !note) return null;
  const n = flags.filter((f) => f.status === 'review').length;

  return (
    <span ref={popoverRef} className="relative inline-flex items-center">
      <button
        type="button"
        className="btn-tactile ml-1.5 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-amber-50 text-[10px] font-bold text-[var(--over)] ring-1 ring-inset ring-amber-300 hover:bg-amber-100 cursor-pointer"
        aria-expanded={open}
        aria-label={n ? `${n} scrape discrepancies` : 'Data audit note'}
        onClick={() => setOpen((v) => !v)}
      >
        {n || 'i'}
      </button>
      {open && (
        <div className="absolute left-0 top-6 z-40 w-72 rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-700 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5">
            <span className="font-semibold text-amber-700">Scrape Discrepancy Note</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-slate-600 font-bold"
            >
              ×
            </button>
          </div>
          {flags.map((f) => (
            <div key={f.field} className="mb-1.5 rounded border border-slate-100 bg-slate-50 p-2">
              <span className="font-mono text-slate-500">scrape {f.field}:</span>{' '}
              <strong className="text-slate-900">{f.value ?? 'unavailable'}</strong>
              <p className="mt-0.5 text-[11px] text-slate-500">{f.note}</p>
            </div>
          ))}
          {note && <p className="mt-1.5 text-slate-500 italic">{note}</p>}
        </div>
      )}
    </span>
  );
}
