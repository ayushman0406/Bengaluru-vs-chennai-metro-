import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CITIES } from '../data/overview.js';
import { CHAPTERS, STATIONS } from '../data/beats.js';
import FlapText, { flap } from '../components/FlapText.jsx';

gsap.registerPlugin(ScrollTrigger);

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };
// Scroll length of each pinned scene, as a percentage of the viewport. Long on
// purpose: every element gets time to arrive, be read, and leave.
const STATION_PIN = 260;
const CHAPTER_PIN = 170;

/* Splits a line into words; the first half will arrive from the left, the rest from the right. */
function Words({ text, className = '' }) {
  const words = text.split(' ');
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i}>
            <span className="inline-block overflow-hidden pb-[0.1em] align-bottom">
              <span data-word data-side={i < words.length / 2 ? -1 : 1} className="inline-block will-change-transform">
                {w}
              </span>
            </span>
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </span>
  );
}

const sideOf = (el) => Number(el.dataset.side) || 1;

/* Shared scene behaviour: pinned and scrubbed on desktop, simple side reveals on
   phones, nothing under reduced motion. `build` adds the desktop timeline steps. */
function useScene(ref, pin, build, mobile) {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add({ desktop: '(min-width: 1024px)', reduced: '(prefers-reduced-motion: reduce)' }, (ctx) => {
      if (ctx.conditions.reduced) return;
      if (ctx.conditions.desktop) {
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out' },
          scrollTrigger: { trigger: ref.current, start: 'top top', end: `+=${pin}%`, pin: true, scrub: 1.2, invalidateOnRefresh: true },
        });
        build(tl, ref.current);
      } else {
        mobile(ref.current);
      }
    }, ref);
    return () => mm.revert();
  }, []);
}

function ChapterIntro({ chapter }) {
  const ref = useRef(null);
  useScene(
    ref,
    CHAPTER_PIN,
    (tl, root) => {
      const letters = gsap.utils.toArray('[data-letter]', root);
      // The chapter word assembles from both edges, letters converging on the train.
      tl.fromTo(letters, { xPercent: (i, el) => sideOf(el) * 700, opacity: 0, skewX: (i, el) => sideOf(el) * -25 }, { xPercent: 0, opacity: 1, skewX: 0, duration: 0.5, ease: 'expo.out', stagger: { each: 0.035, from: 'edges' } }, 0);
      tl.fromTo('[data-num]', { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: 0.4 }, 0.1);
      tl.fromTo('[data-thesis]', { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.35, ease: 'power2.inOut' }, 0.45);
      tl.fromTo('[data-verdict]', { clipPath: 'inset(0% 50% 0% 50% round 999px)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0% round 999px)', opacity: 1, duration: 0.35, ease: 'power2.inOut' }, 0.7);
      tl.to({}, { duration: 0.45 });
      tl.to(letters, { xPercent: (i, el) => sideOf(el) * 600, opacity: 0, duration: 0.4, ease: 'power2.in', stagger: { each: 0.02, from: 'center' } }, '>');
      tl.to(['[data-num]', '[data-thesis]', '[data-verdict]'], { opacity: 0, duration: 0.3 }, '<');
    },
    (root) => {
      gsap.fromTo(root.querySelectorAll('[data-letter]'), { xPercent: (i, el) => sideOf(el) * 300, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: root, start: 'top 75%', once: true } });
    },
  );

  const letters = [...chapter.title.toUpperCase()];
  return (
    <section ref={ref} data-ride-stop data-pin={CHAPTER_PIN} aria-labelledby={`${chapter.id}-title`} className="relative flex min-h-[70svh] flex-col items-center justify-between overflow-hidden px-4 pb-16 pt-28 text-center lg:h-[100svh] lg:min-h-0">
      <div>
        <p data-num className="font-fig text-sm font-bold tracking-[0.3em] text-ink-body">CHAPTER {chapter.number}</p>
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
  return (
    <div data-car data-side={code === 'BLR' ? -1 : 1} className={`relative w-full lg:absolute lg:top-1/2 lg:w-[min(380px,28vw)] lg:-translate-y-1/2 ${code === 'BLR' ? 'lg:left-[6%] xl:left-[9%]' : 'lg:right-[6%] xl:right-[9%]'}`}>
      {/* Speed streak trailing behind the card as it brakes into place. */}
      <span
        data-streak
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 hidden h-[3px] w-[60vw] -translate-y-1/2 lg:block ${code === 'BLR' ? 'right-full origin-right' : 'left-full origin-left'}`}
        style={{ background: `linear-gradient(${code === 'BLR' ? 'to right' : 'to left'}, transparent, ${ACCENT[code]})` }}
      />
      <article className={`card overflow-hidden p-6 sm:p-7 ${code === 'MAA' ? 'lg:text-right' : ''}`}>
        <span className={`absolute inset-y-0 w-1.5 ${code === 'BLR' ? 'left-0' : 'left-0 lg:left-auto lg:right-0'}`} style={{ background: ACCENT[code] }} aria-hidden="true" />
        <div className={`flex items-center justify-between gap-3 ${code === 'MAA' ? 'lg:flex-row-reverse' : ''}`}>
          <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: ACCENT[code] }}>
            {CITIES[code].name}
          </p>
          <span data-stamp={city.leads ? 'win' : 'lose'} className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider" style={city.leads ? { background: ACCENT[code], color: 'var(--on-accent)' } : { color: 'var(--muted)', border: '1px solid var(--line-strong)' }}>
            {city.leads ? 'Leads' : 'Trails'}
          </span>
        </div>
        <p className="mt-3 font-fig text-[clamp(2.75rem,5vw,4.75rem)] font-extrabold leading-none tracking-tight text-ink">
          <FlapText text={city.value} />
        </p>
        {city.sub && <p className="mt-2 text-sm font-medium text-ink-body">{city.sub}</p>}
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
      const words = gsap.utils.toArray('[data-word]', root);
      const cars = gsap.utils.toArray('[data-car]', root);
      const streaks = gsap.utils.toArray('[data-streak]', root);
      const vw = () => window.innerWidth;
      tl.fromTo('[data-kicker]', { xPercent: -120, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.2 }, 0);
      // The question assembles from both edges.
      tl.fromTo(words, { xPercent: (i, el) => sideOf(el) * 130, opacity: 0, skewX: (i, el) => sideOf(el) * -14 }, { xPercent: 0, opacity: 1, skewX: 0, duration: 0.3, stagger: { each: 0.03, from: 'edges' } }, 0.02);
      // Each city pulls in from its own side and brakes, streak shrinking behind it.
      cars.forEach((car, i) => {
        const s = sideOf(car);
        const at = 0.18 + i * 0.12;
        tl.fromTo(car, { x: () => s * vw() * 0.7, skewX: s * -16, opacity: 0 }, { x: 0, skewX: 0, opacity: 1, duration: 0.32, ease: 'expo.out' }, at);
        tl.fromTo(streaks[i], { scaleX: 1, opacity: 0.9 }, { scaleX: 0, opacity: 0, duration: 0.3, ease: 'expo.out' }, at + 0.03);
        tl.call(() => flap(car), null, at + 0.12);
      });
      // The leader is marked; the other side steps back.
      tl.fromTo('[data-stamp="win"]', { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.12, ease: 'back.out(2)' }, 0.62);
      tl.fromTo('[data-stamp="lose"]', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.62);
      tl.to(cars.filter((c) => !c.querySelector('[data-stamp="win"]')), { opacity: 0.5, duration: 0.15 }, 0.66);
      // Why it matters, opening from the centre outwards.
      tl.fromTo('[data-note]', { clipPath: 'inset(0% 50% 0% 50% round 20px)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', opacity: 1, duration: 0.25, ease: 'power2.inOut' }, 0.72);
      // Hold so it can be read, then everything pulls back out the way it came.
      tl.to({}, { duration: 0.32 });
      cars.forEach((car) => tl.to(car, { x: () => sideOf(car) * vw() * 0.7, skewX: sideOf(car) * 16, opacity: 0, duration: 0.3, ease: 'power3.in' }, 1.3));
      tl.to(words, { xPercent: (i, el) => sideOf(el) * 130, opacity: 0, duration: 0.25, ease: 'power2.in', stagger: { each: 0.02, from: 'center' } }, 1.3);
      tl.to('[data-note]', { clipPath: 'inset(0% 50% 0% 50% round 20px)', opacity: 0, duration: 0.2, ease: 'power2.in' }, 1.3);
      tl.to('[data-kicker]', { xPercent: -120, opacity: 0, duration: 0.2 }, 1.3);
    },
    (root) => {
      root.querySelectorAll('[data-car]').forEach((car) => {
        gsap.fromTo(car, { x: sideOf(car) * 120, opacity: 0 }, { x: 0, opacity: 1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: car, start: 'top 85%', once: true, onEnter: () => flap(car) } });
      });
      gsap.fromTo(root.querySelectorAll('[data-word]'), { xPercent: (i, el) => sideOf(el) * 110, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: root, start: 'top 80%', once: true } });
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
      className="relative overflow-hidden px-4 pb-16 pt-24 sm:px-6 lg:h-[100svh] lg:pb-0"
    >
      <div className="mx-auto max-w-4xl text-center">
        <p data-kicker className="font-fig text-xs font-bold tracking-[0.25em] text-ink-body">
          ROUND {String(station.order).padStart(2, '0')} OF {String(total).padStart(2, '0')} · {station.rule.toUpperCase()}
        </p>
        <h3 id={`${station.id}-q`} className="mt-3 text-[clamp(2rem,4.6vw,4.25rem)] font-extrabold leading-[1.02] tracking-tight text-ink">
          <Words text={station.question} />
        </h3>
      </div>

      {/* Phones: the train shows through this gap. */}
      <div className="h-[22svh] lg:hidden" aria-hidden="true" />

      <div className="grid gap-4 sm:grid-cols-2 lg:block">
        <CityCar code="BLR" city={sides.BLR} />
        <CityCar code="MAA" city={sides.MAA} />
      </div>

      <div className="mt-6 flex justify-center lg:absolute lg:inset-x-0 lg:bottom-[7%] lg:mt-0">
        <p data-note className="hud-pill max-w-2xl rounded-[20px] px-6 py-4 text-center text-sm leading-relaxed text-ink-body sm:text-base">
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
