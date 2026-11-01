import { useEffect, useRef, useState } from 'react';
import { useActiveSection } from '../lib/hooks.js';
import { scrollToElement } from '../lib/smoothScroll.js';

export const STOPS = [
  { id: 'scorecard', label: 'Civic Square' },
  { id: 'central-journey', label: 'Three Battles' },
  { id: 'cost', label: 'Cost' },
  { id: 'delays', label: 'Delays' },
  { id: 'corridors', label: 'Corridors' },
  { id: 'timeline', label: 'Openings' },
  { id: 'sources', label: 'Sources' },
  { id: 'terminus', label: 'Terminus' },
];

/* A metro line diagram down the left edge. Stops sit where their sections
   actually start on the page, and the train marker rides --scroll. */
export default function LineMap() {
  const active = useActiveSection(STOPS.map((s) => s.id));
  const [pos, setPos] = useState({});
  const railRef = useRef(null);

  useEffect(() => {
    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const next = {};
      for (const s of STOPS) {
        const el = document.getElementById(s.id);
        if (el) next[s.id] = Math.min(1, Math.max(0, (el.getBoundingClientRect().top + window.scrollY - 80) / max));
      }
      setPos(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  const activeIndex = STOPS.findIndex((s) => s.id === active);

  return (
    <nav aria-label="Journey" className="fixed left-5 top-1/2 z-40 hidden h-[58vh] -translate-y-1/2 xl:block">
      <div ref={railRef} className="relative h-full w-3">
        <span className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 rounded-full bg-line-strong" aria-hidden="true" />
        <span
          className="absolute left-1/2 top-0 w-1 origin-top -translate-x-1/2 rounded-full"
          style={{ height: '100%', transform: 'translateX(-50%) scaleY(var(--scroll))', background: 'linear-gradient(var(--blr), var(--maa))' }}
          aria-hidden="true"
        />
        {STOPS.map((s, i) => {
          const isActive = i === activeIndex;
          const passed = i < activeIndex;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToElement(document.getElementById(s.id));
              }}
              aria-current={isActive ? 'location' : undefined}
              className="group absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center"
              style={{ top: `${(pos[s.id] ?? i / (STOPS.length - 1)) * 100}%` }}
            >
              <span
                className={`block rounded-full border-2 transition-transform duration-200 ${
                  isActive ? 'h-4 w-4 scale-110 border-ink bg-page' : passed ? 'h-3 w-3 border-ink bg-ink' : 'h-3 w-3 border-line-strong bg-page'
                }`}
              />
              <span
                className={`hud-pill absolute left-6 whitespace-nowrap px-2.5 py-0.5 text-[11px] font-bold transition-opacity duration-200 ${
                  isActive ? 'text-ink opacity-100' : 'text-ink-body opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                }`}
              >
                {s.label}
              </span>
            </a>
          );
        })}
        {/* The train marker. */}
        <span
          className="absolute left-1/2 top-0 block h-0 w-0"
          style={{ transform: 'translate(-50%, calc(var(--scroll) * 58vh))' }}
          aria-hidden="true"
        >
          <span className="absolute -left-[9px] -top-[5px] block h-[10px] w-[18px] rounded-[3px] border border-ink bg-panel shadow-sm" />
        </span>
      </div>
    </nav>
  );
}
