import { useEffect, useRef, useState } from 'react';
import { CITIES, NEXT_ROUND } from '../data/overview.js';
import { BATTLES } from '../data/battles.js';
import { fig } from '../lib/format.js';
import { Reveal, SectionHeader } from '../components/ui.jsx';
import { scrollToElement } from '../lib/smoothScroll.js';

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };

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
    <article className="card p-5 sm:p-6">
      <header className={`flex items-baseline justify-between gap-3 border-b border-line pb-3 ${right ? 'lg:flex-row-reverse' : ''}`}>
        <div className={right ? 'lg:text-right' : ''}>
          <p className="kicker" style={{ color: ACCENT[code] }}>
            {CITIES[code].system}
          </p>
          <h3 className="font-display mt-1 text-2xl font-semibold leading-none text-ink">{CITIES[code].name}</h3>
        </div>
        <p className="font-fig shrink-0 whitespace-nowrap text-sm text-ink-body">
          <span className="text-lg text-ink">{won}</span> of {battle.rows.length}
        </p>
      </header>

      <ul className="mt-3 space-y-3">
        {battle.rows.map((r) => {
          const mine = r[key];
          const other = r[code === 'BLR' ? 'maa' : 'blr'];
          const leads = r.winner === code;
          const max = Math.max(mine?.value ?? 0, other?.value ?? 0);
          const width = mine?.value == null || max <= 0 ? 0 : (mine.value / max) * 100;
          return (
            <li key={r.id} style={{ opacity: leads ? 1 : 0.55 }}>
              <div className={`flex items-baseline justify-between gap-3 ${right ? 'lg:flex-row-reverse' : ''}`}>
                <span className="text-[13px] text-ink-body">
                  {r.name}
                  {leads && <span className="ml-1.5 text-[11px] font-semibold text-ink">· Leads</span>}
                </span>
                <span className="font-fig text-[15px] text-ink">{fig(mine?.label)}</span>
              </div>
              <div className={`mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-panel-elevated ${right ? 'lg:justify-end' : ''}`}>
                <span
                  className="h-full rounded-full transition-[width] duration-700 ease-[var(--ease-out)]"
                  style={{ width: `${width}%`, background: ACCENT[code] }}
                />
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
    <details className="group mt-2 text-[13px] text-ink-body">
      <summary className="cursor-pointer list-none text-muted hover:text-ink">
        <span className="group-open:hidden">How these rounds are scored ↓</span>
        <span className="hidden group-open:inline">Hide scoring notes ↑</span>
      </summary>
      <ul className="mt-2 space-y-1.5">
        {battle.rows.map((r) => (
          <li key={r.id}>
            <span className="font-medium text-ink">{r.name}</span> ({r.direction === 'more' ? 'higher wins' : 'lower wins'}).{' '}
            {r.note}
          </li>
        ))}
      </ul>
    </details>
  );
}

function NextRoundCard({ code }) {
  return (
    <article className="card p-5 sm:p-6">
      <h3 className="flex items-center gap-2 text-base font-semibold text-ink">
        <span className="h-2 w-2 rounded-full" style={{ background: ACCENT[code] }} aria-hidden="true" />
        What would move {CITIES[code].name}
      </h3>
      <ul className="mt-3 space-y-2.5 text-[14px] leading-relaxed text-ink-body">
        {NEXT_ROUND[code].map((t) => (
          <li key={t} className="border-l-2 pl-3" style={{ borderColor: ACCENT[code] }}>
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

  const goTo = (idx) => {
    scrollToElement(sentinels.current[idx]);
  };

  const cur = BATTLES[active];

  return (
    <section id="central-journey" aria-labelledby="battles-heading" className="relative">
      <div className="px-4 pt-16 sm:px-6 sm:pt-24">
        <SectionHeader
          kicker="The three battles"
          title={<span id="battles-heading">Eight rounds, grouped by what they measure</span>}
          lede="Scale rounds reward building. Cost and delay rounds reward keeping promises. Bars compare the two cities within each round."
        />
      </div>

      {/* Desktop: sticky stage, one battle per viewport of scroll. */}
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

        <div className="sticky top-16 flex h-[calc(100svh-4rem)] flex-col justify-center gap-6 px-6 py-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
            <div>
              <p className="kicker">
                Battle {String(active + 1).padStart(2, '0')} of {String(BATTLES.length).padStart(2, '0')}
              </p>
              <h3 key={cur.id} className="swap-in font-display mt-1 text-3xl font-semibold text-ink">
                {cur.title}
              </h3>
            </div>
            <div role="tablist" aria-label="Battles" className="flex items-center gap-1 rounded-full border border-line bg-panel p-1">
              {BATTLES.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={active === idx}
                  onClick={() => goTo(idx)}
                  className={`btn-tactile rounded-full px-3.5 py-1 text-[13px] font-medium ${
                    active === idx ? 'bg-ink text-page' : 'text-ink-body hover:text-ink'
                  }`}
                >
                  <span className="font-fig mr-1 opacity-60">{String(idx + 1).padStart(2, '0')}</span>
                  {b.short}
                </button>
              ))}
            </div>
          </div>

          <div key={cur.id} className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,360px)_1fr_minmax(0,360px)] items-center gap-6">
            <div className="swap-in">
              <BattleCard battle={cur} code="BLR" />
            </div>
            <div aria-hidden="true" />
            <div className="swap-in" style={{ animationDelay: '60ms' }}>
              <BattleCard battle={cur} code="MAA" align="right" />
            </div>
          </div>

          <div className="card mx-auto w-full max-w-4xl px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] text-ink">
                <span className="kicker mr-2">Verdict</span>
                {verdict(cur)}
              </p>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {BATTLES.map((b, idx) => (
                  <span
                    key={b.id}
                    className={`h-1.5 rounded-full transition-all duration-300 ${idx === active ? 'w-6 bg-ink' : 'w-1.5 bg-line-strong'}`}
                  />
                ))}
              </div>
            </div>
            <BattleNotes battle={cur} />
          </div>
        </div>
      </div>

      {/* Mobile and tablet: the same battles, stacked. */}
      <div className="space-y-14 px-4 py-12 sm:px-6 lg:hidden">
        {BATTLES.map((b, idx) => (
          <Reveal key={b.id}>
            <p className="kicker">Battle {String(idx + 1).padStart(2, '0')}</p>
            <h3 className="font-display mt-1 text-2xl font-semibold text-ink">{b.title}</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <BattleCard battle={b} code="BLR" />
              <BattleCard battle={b} code="MAA" />
            </div>
            <div className="card mt-4 px-4 py-3">
              <p className="text-[15px] text-ink">
                <span className="kicker mr-2">Verdict</span>
                {verdict(b)}
              </p>
              <BattleNotes battle={b} />
            </div>
          </Reveal>
        ))}
      </div>

      <div className="px-4 pb-16 sm:px-6 sm:pb-24">
        <Reveal className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <NextRoundCard code="BLR" />
          <NextRoundCard code="MAA" />
        </Reveal>
      </div>
    </section>
  );
}
