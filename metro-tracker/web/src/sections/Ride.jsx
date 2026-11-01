import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CITIES } from '../data/overview.js';
import { CHAPTERS, STATIONS } from '../data/beats.js';
import FlapText, { flap } from '../components/FlapText.jsx';
import { PINNED } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };
// Scroll length of each pinned scene, as a percentage of the viewport. Long on
// purpose: every element gets time to arrive, be read, and leave.
const STATION_PIN = 260;
const CHAPTER_PIN = 170;
// Pinned scenes fill the screen whenever they are pinned.
const SCENE = '[@media(min-height:520px)]:h-[100svh]';

/* Splits a line in two: the first half arrives from the left edge of the
   screen, the second from the right, and they meet in the middle. */
function Halves({ text }) {
  const words = text.split(' ');
  const cut = Math.ceil(words.length / 2);
  const halves = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')].filter(Boolean);
  return (
    <span>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {halves.map((h, i) => (
          <span key={h}>
            <span data-half data-side={i === 0 ? -1 : 1} className="inline-block will-change-transform">
              {h}
            </span>
            {i < halves.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </span>
  );
}

const sideOf = (el) => Number(el.dataset.side) || 1;
const vw = () => window.innerWidth;

/* Shared scene behaviour: pinned and scrubbed whenever the screen is tall
   enough, plain scroll-linked arrivals when it is not, nothing under reduced
   motion. `build` adds the pinned timeline's steps. */
function useScene(ref, pin, build, flowing) {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add({ pinned: PINNED, reduced: '(prefers-reduced-motion: reduce)' }, (ctx) => {
      if (ctx.conditions.reduced) return;
      if (ctx.conditions.pinned) {
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out' },
          scrollTrigger: { trigger: ref.current, start: 'top top', end: `+=${pin}%`, pin: true, scrub: 1.4, invalidateOnRefresh: true },
        });
        build(tl, ref.current);
      } else {
        flowing(ref.current);
      }
    }, ref);
    return () => mm.revert();
  }, []);
}

/* Unpinned fallback: each element drifts in from its side as it scrolls up. */
function flowIn(targets, trigger) {
  gsap.fromTo(
    targets,
    { x: (i, el) => sideOf(el) * vw() * 0.45, opacity: 0 },
    { x: 0, opacity: 1, ease: 'power2.out', stagger: 0.08, scrollTrigger: { trigger, start: 'top 95%', end: 'top 40%', scrub: 1 } },
  );
}

function ChapterIntro({ chapter }) {
  const ref = useRef(null);
  useScene(
    ref,
    CHAPTER_PIN,
    (tl, root) => {
      const letters = gsap.utils.toArray('[data-letter]', root);
      // The chapter word assembles from both edges, letters converging on the train.
      tl.fromTo(letters, { xPercent: (i, el) => sideOf(el) * 700, opacity: 0, skewX: (i, el) => sideOf(el) * -25 }, { xPercent: 0, opacity: 1, skewX: 0, duration: 0.7, ease: 'expo.out', stagger: { each: 0.05, from: 'edges' } }, 0);
      tl.fromTo('[data-num]', { x: () => -vw() * 0.4, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5 }, 0.1);
      tl.fromTo('[data-thesis]', { x: () => vw() * 0.4, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5 }, 0.45);
      tl.fromTo('[data-verdict]', { clipPath: 'inset(0% 50% 0% 50% round 999px)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0% round 999px)', opacity: 1, duration: 0.4, ease: 'power2.inOut' }, 0.85);
      tl.to({}, { duration: 0.45 });
      tl.to(letters, { xPercent: (i, el) => sideOf(el) * 600, opacity: 0, duration: 0.45, ease: 'power2.in', stagger: { each: 0.03, from: 'center' } }, '>');
      tl.to('[data-num]', { x: () => -vw() * 0.4, opacity: 0, duration: 0.4, ease: 'power2.in' }, '<');
      tl.to('[data-thesis]', { x: () => vw() * 0.4, opacity: 0, duration: 0.4, ease: 'power2.in' }, '<');
      tl.to('[data-verdict]', { opacity: 0, duration: 0.3 }, '<');
    },
    (root) => flowIn(root.querySelectorAll('[data-letter]'), root),
  );

  const letters = [...chapter.title.toUpperCase()];
  return (
    <section
      ref={ref}
      data-ride-stop
      data-pin={CHAPTER_PIN}
      aria-labelledby={`${chapter.id}-title`}
      className={`relative flex min-h-[70svh] flex-col items-center justify-between overflow-hidden px-4 pb-16 pt-28 text-center ${SCENE}`}
    >
      <div>
        <p data-num className="font-fig text-sm font-bold tracking-[0.3em] text-ink-body">
          CHAPTER {chapter.number}
        </p>
        <h2 id={`${chapter.id}-title`} className="mt-2 text-[clamp(4rem,15vw,13rem)] font-extrabold leading-[0.85] tracking-tighter text-ink">
          <span className="sr-only">{chapter.title}</span>
          <span aria-hidden="true">
            {letters.map((ch, i) => (
              <span key={i} data-letter data-side={i < letters.length / 2 ? -1 : 1} className="inline-block will-change-transform">
                {ch}
              </span>
            ))}
          </span>
        </h2>
        <p data-thesis className="mt-3 text-lg font-semibold text-ink-body sm:text-xl">
          {chapter.thesis}
        </p>
      </div>
      <p
        data-verdict
        className="hud-pill px-6 py-2.5 text-base font-extrabold text-ink sm:text-lg"
        style={chapter.leader ? { boxShadow: `0 0 0 2px ${ACCENT[chapter.leader]}` } : undefined}
      >
        {chapter.verdict}
      </p>
    </section>
  );
}

function CityCar({ code, city }) {
  const left = code === 'BLR';
  return (
    <div data-car data-side={left ? -1 : 1} className={`relative w-full lg:absolute lg:top-1/2 lg:w-[min(380px,28vw)] lg:-translate-y-1/2 ${left ? 'lg:left-[6%] xl:left-[9%]' : 'lg:right-[6%] xl:right-[9%]'}`}>
      {/* Speed streak trailing behind the card as it brakes into place. */}
      <span
        data-streak
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 h-[3px] w-[60vw] -translate-y-1/2 ${left ? 'right-full origin-right' : 'left-full origin-left'}`}
        style={{ background: `linear-gradient(${left ? 'to right' : 'to left'}, transparent, ${ACCENT[code]})` }}
      />
      <article className={`card overflow-hidden p-4 sm:p-6 lg:p-7 ${left ? '' : 'text-right'}`}>
        <span className={`absolute inset-y-0 w-1.5 ${left ? 'left-0' : 'right-0'}`} style={{ background: ACCENT[code] }} aria-hidden="true" />
        <div className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 ${left ? '' : 'flex-row-reverse'}`}>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] sm:text-xs" style={{ color: ACCENT[code] }}>
            {CITIES[code].name}
          </p>
          <span data-stamp={city.leads ? 'win' : 'lose'} className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider" style={city.leads ? { background: ACCENT[code], color: 'var(--on-accent)' } : { color: 'var(--muted)', border: '1px solid var(--line-strong)' }}>
            {city.leads ? 'Leads' : 'Trails'}
          </span>
        </div>
        <p className="mt-3 font-fig text-[clamp(1.75rem,6.4vw,3rem)] font-extrabold leading-none tracking-tight text-ink lg:text-[clamp(2.75rem,5vw,4.75rem)]">
          <FlapText text={city.value} />
        </p>
        {city.sub && <p className="mt-2 text-xs font-medium text-ink-body sm:text-sm">{city.sub}</p>}
      </article>
    </div>
  );
}

function Station({ station, total }) {
  const ref = useRef(null);
  useScene(
    ref,
    STATION_PIN,
    (tl, root) => {
      const halves = gsap.utils.toArray('[data-half]', root);
      const cars = gsap.utils.toArray('[data-car]', root);
      const streaks = gsap.utils.toArray('[data-streak]', root);
      tl.fromTo('[data-kicker]', { x: () => -vw() * 0.5, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35 }, 0);
      // The question's two halves travel in from opposite edges and meet.
      tl.fromTo(halves, { x: (i, el) => sideOf(el) * vw() * 0.8, opacity: 0, skewX: (i, el) => sideOf(el) * -10 }, { x: 0, opacity: 1, skewX: 0, duration: 0.55 }, 0.05);
      // Each city pulls in from its own side and brakes, streak shrinking behind it.
      cars.forEach((car, i) => {
        const s = sideOf(car);
        const at = 0.4 + i * 0.14;
        tl.fromTo(car, { x: () => s * vw() * 1.05, skewX: s * -14, opacity: 0 }, { x: 0, skewX: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }, at);
        tl.fromTo(streaks[i], { scaleX: 1, opacity: 0.9 }, { scaleX: 0, opacity: 0, duration: 0.45, ease: 'expo.out' }, at + 0.05);
        tl.call(() => flap(car), null, at + 0.2);
      });
      // The leader is marked; the other side steps back.
      tl.fromTo('[data-stamp="win"]', { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.14, ease: 'back.out(2)' }, 0.88);
      tl.fromTo('[data-stamp="lose"]', { opacity: 0 }, { opacity: 1, duration: 0.14 }, 0.88);
      tl.to(cars.filter((c) => !c.querySelector('[data-stamp="win"]')), { opacity: 0.5, duration: 0.18 }, 0.93);
      // Why it matters, opening from the centre outwards.
      tl.fromTo('[data-note]', { clipPath: 'inset(0% 50% 0% 50% round 20px)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', opacity: 1, duration: 0.32, ease: 'power2.inOut' }, 1.0);
      // Hold so it can be read, then everything pulls back out the way it came.
      tl.to({}, { duration: 0.3 });
      const out = 1.62;
      cars.forEach((car) => tl.to(car, { x: () => sideOf(car) * vw() * 1.05, skewX: sideOf(car) * 14, opacity: 0, duration: 0.36, ease: 'power3.in' }, out));
      tl.to(halves, { x: (i, el) => sideOf(el) * vw() * 0.8, opacity: 0, duration: 0.36, ease: 'power3.in' }, out);
      tl.to('[data-note]', { clipPath: 'inset(0% 50% 0% 50% round 20px)', opacity: 0, duration: 0.26, ease: 'power2.in' }, out);
      tl.to('[data-kicker]', { x: () => -vw() * 0.5, opacity: 0, duration: 0.3, ease: 'power2.in' }, out);
    },
    (root) => {
      flowIn(root.querySelectorAll('[data-half]'), root);
      root.querySelectorAll('[data-car]').forEach((car) => {
        flowIn(car, car);
        ScrollTrigger.create({ trigger: car, start: 'top 70%', once: true, onEnter: () => flap(car) });
      });
    },
  );

  const sides = {
    BLR: { ...station.blr, leads: station.winner === 'BLR' },
    MAA: { ...station.maa, leads: station.winner === 'MAA' },
  };

  return (
    <section
      ref={ref}
      data-ride-stop
      data-station
      data-pin={STATION_PIN}
      aria-labelledby={`${station.id}-q`}
      className={`relative flex flex-col overflow-hidden px-4 pb-6 pt-24 sm:px-6 lg:block lg:pb-0 ${SCENE}`}
    >
      <div className="mx-auto max-w-4xl text-center">
        <p data-kicker className="font-fig text-[11px] font-bold tracking-[0.25em] text-ink-body sm:text-xs">
          ROUND {String(station.order).padStart(2, '0')} OF {String(total).padStart(2, '0')} · {station.rule.toUpperCase()}
        </p>
        <h3 id={`${station.id}-q`} className="mt-3 text-[clamp(1.85rem,4.6vw,4.25rem)] font-extrabold leading-[1.04] tracking-tight text-ink">
          <Halves text={station.question} />
        </h3>
      </div>

      {/* Narrow screens: the train shows through this gap. */}
      <div className="min-h-[16svh] flex-1 lg:hidden" aria-hidden="true" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:block">
        <CityCar code="BLR" city={sides.BLR} />
        <CityCar code="MAA" city={sides.MAA} />
      </div>

      <div className="mt-4 flex justify-center lg:absolute lg:inset-x-0 lg:bottom-[7%] lg:mt-0">
        <p data-note className="hud-pill max-w-2xl rounded-[20px] px-5 py-3 text-center text-[13px] leading-relaxed text-ink-body sm:px-6 sm:py-4 sm:text-base">
          <span className="font-extrabold text-ink">{CITIES[station.winner].name} takes this round.</span> {station.note}
        </p>
      </div>
    </section>
  );
}

const tallyOf = (id) => {
  const { blr, maa } = STATIONS.find((s) => s.id === id).tally;
  return `${blr}-${maa}`;
};

export default function Ride() {
  return (
    <>
      {CHAPTERS.map((ch) => (
        <div key={ch.id} id={ch.id}>
          <ChapterIntro chapter={ch} />
          {ch.stations.map((st) => (
            <div key={st.id} data-station-wrap data-tally={tallyOf(st.id)}>
              <Station station={STATIONS.find((s) => s.id === st.id)} total={STATIONS.length} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
