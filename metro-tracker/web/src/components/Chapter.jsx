import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sideReveal } from '../lib/sideReveal.js';

gsap.registerPlugin(ScrollTrigger);

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };

/* How each figure enters, given the side of the screen its slot is on (-1 left, 1 right).
   Everything arrives from that side; the move differs. */
const ENTER = {
  slide: (s) => ({ xPercent: s * 170, rotate: s * 6, opacity: 0 }),
  swing: (s) => ({ xPercent: s * 50, rotateY: s * -88, transformPerspective: 1000, transformOrigin: s < 0 ? '0% 50%' : '100% 50%', opacity: 0 }),
  skew: (s) => ({ xPercent: s * 150, skewX: s * -20, opacity: 0 }),
  blur: (s) => ({ xPercent: s * 130, scale: 0.9, filter: 'blur(16px)', opacity: 0 }),
  stretch: (s) => ({ scaleX: 0, transformOrigin: s < 0 ? '0% 50%' : '100% 50%', opacity: 0 }),
  wipe: (s) => ({ clipPath: s < 0 ? 'inset(0% 100% 0% 0% round 22px)' : 'inset(0% 0% 0% 100% round 22px)' }),
};
const SETTLED = { xPercent: 0, rotate: 0, rotateY: 0, skewX: 0, scale: 1, scaleX: 1, opacity: 1, filter: 'blur(0px)', clipPath: 'inset(0% 0% 0% 0% round 22px)' };

/* Headline treatments, one per chapter; letters always fly in from the sides. */
const half = (i, _, a) => (i < a.length / 2 ? -1 : 1);
const TITLE = {
  converge: { xPercent: (i, el, a) => half(i, el, a) * 420, opacity: 0, stagger: { each: 0.012, from: 'edges' } },
  zip: { xPercent: (i) => (i % 2 ? 1 : -1) * 520, opacity: 0, stagger: 0.01 },
  left: { xPercent: -600, skewX: 30, opacity: 0, stagger: { each: 0.014, from: 'end' } },
  right: { xPercent: 600, skewX: -30, opacity: 0, stagger: 0.014 },
  scatter: { xPercent: (i, el, a) => half(i, el, a) * 300, rotate: (i) => ((i * 37) % 60) - 30, filter: 'blur(10px)', opacity: 0, stagger: { each: 0.01, from: 'random' } },
};

/* Slots around the centre of the screen. The middle stays clear for the train. */
const SLOTS = [
  { cls: 'lg:left-[5%] xl:left-[9%] lg:top-[30%]', side: -1 },
  { cls: 'lg:right-[5%] xl:right-[9%] lg:top-[30%]', side: 1 },
  { cls: 'lg:left-[7%] xl:left-[12%] lg:bottom-[9%]', side: -1 },
  { cls: 'lg:right-[7%] xl:right-[12%] lg:bottom-[9%]', side: 1 },
];

function Chars({ text }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w, all) => (
          <span key={w} className="inline-block whitespace-nowrap">
            {[...word].map((ch, i) => (
              <span key={i} data-char className="inline-block will-change-transform">
                {ch}
              </span>
            ))}
            {w < all.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </>
  );
}

/* One chapter of the ride: a pinned stage with the train in the middle and the
   chapter's headline figures arriving around it, then the full data on a glass
   sheet that rises over the scene. */
export default function Chapter({ id, stage, enter, title = 'converge', children }) {
  const stageRef = useRef(null);
  const sheetRef = useRef(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(
      { desktop: '(min-width: 1024px)', reduced: '(prefers-reduced-motion: reduce)' },
      (ctx) => {
        if (ctx.conditions.reduced) return;
        const panels = gsap.utils.toArray('[data-stat]', stageRef.current);
        const chars = gsap.utils.toArray('[data-char]', stageRef.current);

        if (ctx.conditions.desktop) {
          const tl = gsap.timeline({
            defaults: { ease: 'power3.out' },
            scrollTrigger: { trigger: stageRef.current, start: 'top top', end: '+=140%', pin: true, scrub: 0.7, invalidateOnRefresh: true },
          });
          const { stagger, ...from } = TITLE[title];
          tl.fromTo(chars, from, { xPercent: 0, skewX: 0, rotate: 0, filter: 'blur(0px)', opacity: 1, stagger, duration: 0.3 }, 0);
          tl.fromTo('[data-stage-copy="kicker"]', { xPercent: -160, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.2 }, 0.05);
          tl.fromTo('[data-stage-copy="lede"]', { xPercent: 120, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.2 }, 0.18);
          panels.forEach((p, i) => {
            tl.fromTo(p, ENTER[enter[i]](SLOTS[i].side), { ...SETTLED, duration: 0.35, immediateRender: true }, 0.12 + i * 0.09);
          });
          // Hold, then everything leaves outward so the train has the screen to itself.
          tl.to({}, { duration: 0.35 });
          panels.forEach((p, i) => {
            tl.to(p, { xPercent: SLOTS[i].side * 140, opacity: 0, rotate: SLOTS[i].side * 4, duration: 0.3, ease: 'power2.in' }, 1.0 + i * 0.03);
          });
          tl.to(chars, { xPercent: (i, el, a) => half(i, el, a) * 360, opacity: 0, stagger: { each: 0.008, from: 'center' }, duration: 0.25, ease: 'power2.in' }, 1.0);
          tl.to('[data-stage-copy="kicker"]', { xPercent: -160, opacity: 0, duration: 0.2 }, 1.0);
          tl.to('[data-stage-copy="lede"]', { xPercent: 160, opacity: 0, duration: 0.2 }, 1.0);
        } else {
          panels.forEach((p, i) => {
            gsap.fromTo(p, { xPercent: i % 2 ? 60 : -60, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 90%', once: true } });
          });
          gsap.fromTo(chars, { xPercent: (i, el, a) => half(i, el, a) * 300, opacity: 0 }, { xPercent: 0, opacity: 1, stagger: 0.015, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: stageRef.current, start: 'top 80%', once: true } });
        }

        // The data sheet rises and straightens as it slides over the scene.
        gsap.fromTo(
          sheetRef.current,
          { y: 140, scale: 0.92, rotateX: 10, transformPerspective: 1400, transformOrigin: '50% 0%' },
          { y: 0, scale: 1, rotateX: 0, ease: 'none', scrollTrigger: { trigger: sheetRef.current, start: 'top bottom', end: 'top 40%', scrub: 0.6 } },
        );
      },
      stageRef,
    );
    const stopReveal = sideReveal(sheetRef.current);
    return () => {
      stopReveal();
      mm.revert();
    };
  }, [enter, title]);

  return (
    <div id={id} className="relative">
      <section ref={stageRef} data-stage aria-labelledby={`${id}-stage-title`} className="relative overflow-hidden px-4 pb-10 pt-24 sm:px-6 lg:h-[100svh] lg:pb-0">
        <div className="mx-auto max-w-5xl text-center">
          <p data-stage-copy="kicker" className="board inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-[#ffb21e]" aria-hidden="true" />
            Next station · {stage.station}
          </p>
          <h2 id={`${id}-stage-title`} className="mt-4 text-[clamp(2.4rem,6.2vw,5.75rem)] font-extrabold leading-[0.95] tracking-tight text-ink">
            <Chars text={stage.title} />
          </h2>
          <p data-stage-copy="lede" className="mx-auto mt-3 max-w-xl text-sm font-medium text-ink-body">
            {stage.lede}
          </p>
        </div>

        {/* Phones: the train shows through this gap. */}
        <div className="h-[28svh] lg:hidden" aria-hidden="true" />

        <ul className="grid gap-3 sm:grid-cols-2 lg:block">
          {stage.stats.map((s, i) => (
            <li key={s.label} data-stat className={`card p-5 lg:absolute lg:w-[min(330px,25vw)] ${SLOTS[i].cls}`}>
              {s.city && <span className="absolute inset-y-4 left-0 w-1 rounded-r-full" style={{ background: ACCENT[s.city] }} aria-hidden="true" />}
              <p
                className={`font-fig font-extrabold leading-none tracking-tight ${s.small ? 'text-xl' : 'text-[clamp(1.9rem,2.8vw,2.75rem)]'}`}
                style={{ color: s.city ? ACCENT[s.city] : 'var(--ink)' }}
              >
                {s.value}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-ink-body">{s.label}</p>
            </li>
          ))}
        </ul>

        <p data-stage-copy="lede" className="absolute inset-x-0 bottom-4 hidden text-center font-fig text-[11px] font-bold tracking-wider text-muted lg:block">
          KEEP SCROLLING · THE FULL DATA RISES NEXT ↓
        </p>
      </section>

      <div ref={sheetRef} className="sheet relative z-10 mx-auto w-[min(1400px,96%)]">
        {children}
      </div>
    </div>
  );
}
