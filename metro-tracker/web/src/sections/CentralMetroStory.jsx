import { useEffect, useRef, useState } from 'react';
import { CITIES, NEXT_ROUND } from '../data/overview.js';
import { BATTLES } from '../data/battles.js';
import { fig } from '../lib/format.js';
import { SectionHeader } from '../components/ui.jsx';
import { scrollToElement } from '../lib/smoothScroll.js';
import { sideReveal } from '../lib/sideReveal.js';

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };
const SHOT = { scale: 'Side profile', cost: 'Head-on', delays: 'Rear quarter' };

function verdict(b) {
  const n = b.rows.length;
  if (!b.leader) return `Split ${b.blrWins}–${b.maaWins}. Neither city takes this battle.`;
  const w = b.leader === 'BLR' ? b.blrWins : b.maaWins;
  return `${CITIES[b.leader].name} takes ${w} of ${n} round${n === 1 ? '' : 's'}.`;
}

function BattleCard({ battle, code, align }) {
  const key = code.toLowerCase();
  const right = align === 'right';
  const won = code === 'BLR' ? battle.blrWins : battle.maaWins;

  return (
    <article className="card overflow-hidden p-5 sm:p-6">
      <span className={`absolute inset-y-0 w-1.5 ${right ? 'lg:right-0' : 'left-0'} ${right ? 'left-0 lg:left-auto' : ''}`} style={{ background: ACCENT[code] }} aria-hidden="true" />
      <header className={`flex items-center justify-between gap-3 border-b border-line pb-3 ${right ? 'lg:flex-row-reverse lg:text-right' : ''}`}>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: ACCENT[code] }}>
            {CITIES[code].name} · {CITIES[code].system}
          </p>
          <h3 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink">
            {won} of {battle.rows.length} rounds
          </h3>
        </div>
        <span
          className="shrink-0 rounded px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
          style={
            won > battle.rows.length / 2
              ? { background: ACCENT[code], color: 'var(--on-accent)' }
              : { background: 'var(--glass-row)', color: 'var(--muted)', border: '1px solid var(--glass-edge)' }
          }
        >
          {won > battle.rows.length / 2 ? 'Leads battle' : won === battle.rows.length / 2 ? 'Level' : 'Trails'}
        </span>
      </header>

      <ul className="mt-4 space-y-2">
        {battle.rows.map((r) => {
          const mine = r[key];
          const other = r[code === 'BLR' ? 'maa' : 'blr'];
          const leads = r.winner === code;
          const max = Math.max(mine?.value ?? 0, other?.value ?? 0);
          const width = mine?.value == null || max <= 0 ? 0 : (mine.value / max) * 100;
          return (
            <li key={r.id} className="glass-row px-3 py-2" style={{ opacity: leads ? 1 : 0.6 }}>
              <div className={`flex items-center justify-between gap-3 ${right ? 'lg:flex-row-reverse' : ''}`}>
                <span className="text-xs font-medium text-ink-body">
                  {r.name}
                  {leads && <span className="ml-1.5 text-[10px] font-extrabold uppercase text-ink">· Leads</span>}
                </span>
                <span className="font-fig text-sm font-bold text-ink">{fig(mine?.label)}</span>
              </div>
              <div className={`mt-1.5 flex h-1 overflow-hidden rounded-full bg-line ${right ? 'lg:justify-end' : ''}`}>
                <span data-bar className="h-full origin-left rounded-full" style={{ width: `${width}%`, background: ACCENT[code] }} />
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function BattleNotes({ battle }) {
  return (
    <details className="group mt-2 text-xs text-ink-body">
      <summary className="cursor-pointer list-none font-semibold text-muted hover:text-ink">
        <span className="group-open:hidden">How these rounds are scored ↓</span>
        <span className="hidden group-open:inline">Hide scoring notes ↑</span>
      </summary>
      <ul className="mt-2 space-y-1.5">
        {battle.rows.map((r) => (
          <li key={r.id}>
            <span className="font-bold text-ink">{r.name}</span> ({r.direction === 'more' ? 'higher wins' : 'lower wins'}). {r.note}
          </li>
        ))}
      </ul>
    </details>
  );
}

function NextRoundCard({ code }) {
  return (
    <article className="card overflow-hidden p-6">
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: ACCENT[code] }} aria-hidden="true" />
      <h3 className="text-lg font-extrabold tracking-tight text-ink">What would move {CITIES[code].name}</h3>
      <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink-body">
        {NEXT_ROUND[code].map((t) => (
          <li key={t} className="glass-row border-l-4 p-3" style={{ borderLeftColor: ACCENT[code] }}>
            {t}
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function CentralMetroStory() {
  const [active, setActive] = useState(0);
  const sentinels = useRef([]);
  const stackRef = useRef(null);
  const nextRef = useRef(null);

  // Stacked (phone) battles and the "what would move" cards slide in from the sides.
  useEffect(() => {
    const stops = [sideReveal(stackRef.current), sideReveal(nextRef.current)];
    return () => stops.forEach((stop) => stop());
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number(e.target.dataset.index));
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    sentinels.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const cur = BATTLES[active];
  const n = String(active + 1).padStart(2, '0');

  return (
    <section id="central-journey" aria-labelledby="battles-heading" className="relative">
      <div className="px-4 pt-16 sm:px-6 sm:pt-24">
        <SectionHeader
          kicker="The three battles"
          title={<span id="battles-heading">Eight rounds, grouped by what they measure</span>}
          lede="Scale rounds reward building. Cost and delay rounds reward keeping promises. The camera changes angle with each battle."
        />
      </div>

      {/* Desktop: pinned stage, one battle per viewport of scroll. */}
      <div id="battle-track" className="relative hidden lg:block" style={{ height: `${BATTLES.length * 100}svh` }}>
        {BATTLES.map((b, i) => (
          <div
            key={b.id}
            ref={(el) => (sentinels.current[i] = el)}
            data-index={i}
            className="absolute inset-x-0"
            style={{ top: `${(i * 100) / BATTLES.length}%`, height: `${100 / BATTLES.length}%` }}
            aria-hidden="true"
          />
        ))}

        <div className="sticky top-16 flex h-[calc(100svh-4rem)] flex-col justify-between px-6 py-6 lg:px-8">
          <div className="hud-pill relative z-30 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-2">
            <p className="flex items-center gap-2.5 font-fig text-xs font-bold tracking-wider text-ink">
              <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
              BATTLE {n} // {cur.title.toUpperCase()}
            </p>
            <div role="tablist" aria-label="Battles" className="glass-row flex items-center gap-1 rounded-full p-1">
              {BATTLES.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={active === idx}
                  onClick={() => scrollToElement(sentinels.current[idx])}
                  className={`btn-tactile rounded-full px-3.5 py-1 text-xs font-bold ${
                    active === idx ? 'bg-ink text-page shadow-sm' : 'text-ink-body hover:text-ink'
                  }`}
                >
                  <span className="mr-1 opacity-50">{String(idx + 1).padStart(2, '0')}</span>
                  {b.short}
                </button>
              ))}
            </div>
            <p className="font-fig text-xs font-bold text-ink-body">CAMERA · {SHOT[cur.id].toUpperCase()}</p>
          </div>

          <div key={cur.id} className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,350px)_1fr_minmax(0,350px)] items-center gap-6">
            <div className="swap-left">
              <BattleCard battle={cur} code="BLR" />
            </div>
            <div className="flex justify-center" aria-hidden="true">
              <span key={cur.id} className="swap-in font-fig text-[9rem] font-extrabold leading-none tracking-tighter text-ink/[0.07]">
                {n}
              </span>
            </div>
            <div className="swap-right">
              <BattleCard battle={cur} code="MAA" align="right" />
            </div>
          </div>

          <div className="card relative z-30 mx-auto w-full max-w-4xl px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="text-ink">
                <span className="mr-2 font-extrabold uppercase tracking-wider">Verdict:</span>
                <span className="font-medium text-ink-body">{verdict(cur)}</span>
              </p>
              <div className="flex items-center gap-3 font-fig text-xs text-muted">
                <span>
                  {n} / {String(BATTLES.length).padStart(2, '0')}
                </span>
                <span className="flex h-1.5 w-20 overflow-hidden rounded-full bg-line">
                  <span className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${((active + 1) / BATTLES.length) * 100}%` }} />
                </span>
              </div>
            </div>
            <BattleNotes battle={cur} />
          </div>
        </div>
      </div>

      {/* Mobile and tablet: the same battles, stacked. */}
      <div ref={stackRef} className="space-y-14 px-4 py-12 sm:px-6 lg:hidden">
        {BATTLES.map((b, idx) => (
          <div key={b.id}>
            <p className="font-fig text-xs font-bold tracking-wider text-muted">BATTLE {String(idx + 1).padStart(2, '0')}</p>
            <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">{b.title}</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <BattleCard battle={b} code="BLR" />
              <BattleCard battle={b} code="MAA" />
            </div>
            <div className="card mt-4 px-4 py-3">
              <p className="text-sm text-ink">
                <span className="mr-2 font-extrabold uppercase tracking-wider">Verdict:</span>
                {verdict(b)}
              </p>
              <BattleNotes battle={b} />
            </div>
          </div>
        ))}
      </div>

      <div className="px-4 pb-16 sm:px-6 sm:pb-24">
        <div ref={nextRef} className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <NextRoundCard code="BLR" />
          <NextRoundCard code="MAA" />
        </div>
      </div>
    </section>
  );
}
