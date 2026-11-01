import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const ACCENT = { BLR: 'var(--blr)', MAA: 'var(--maa)' };

/* Where each figure starts before it settles into its slot around the train. */
const ENTER = {
  left: { xPercent: -160, rotate: -6, opacity: 0 },
  right: { xPercent: 160, rotate: 6, opacity: 0 },
  drop: { yPercent: -240, scale: 0.9, opacity: 0 },
  rise: { yPercent: 240, opacity: 0 },
  flip: { rotateX: -88, transformPerspective: 1000, transformOrigin: '50% 100%', opacity: 0 },
  turn: { rotateY: 86, transformPerspective: 1000, transformOrigin: '100% 50%', opacity: 0 },
  wipe: { clipPath: 'inset(0% 0% 0% 100% round 22px)' },
  emerge: { scale: 0.3, opacity: 0, filter: 'blur(14px)' },
};
const SETTLED = { xPercent: 0, yPercent: 0, rotate: 0, rotateX: 0, rotateY: 0, scale: 1, opacity: 1, filter: 'blur(0px)', clipPath: 'inset(0% 0% 0% 0% round 22px)' };

/* Title treatments, one per chapter. */
const TITLE = {
  drop: { yPercent: -120, opacity: 0, stagger: 0.025 },
  rise: { yPercent: 120, opacity: 0, stagger: 0.03 },
  blur: { opacity: 0, filter: 'blur(18px)', scale: 1.15, stagger: 0.02 },
  skew: { xPercent: -40, skewX: -25, opacity: 0, stagger: 0.02 },
  scale: { scale: 0, opacity: 0, stagger: { each: 0.02, from: 'center' } },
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
export default function Chapter({ id, stage, enter, title = 'drop', children }) {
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
          tl.from(chars, { ...from, stagger, duration: 0.3 }, 0);
          tl.from('[data-stage-copy]', { y: 20, opacity: 0, duration: 0.2 }, 0.15);
          panels.forEach((p, i) => {
            tl.fromTo(p, { ...ENTER[enter[i]] }, { ...SETTLED, duration: 0.35, immediateRender: true }, 0.12 + i * 0.09);
          });
          // Hold, then everything leaves outward so the train has the screen to itself.
          tl.to({}, { duration: 0.35 });
          panels.forEach((p, i) => {
            tl.to(p, { xPercent: SLOTS[i].side * 140, opacity: 0, rotate: SLOTS[i].side * 4, duration: 0.3, ease: 'power2.in' }, 1.0 + i * 0.03);
          });
          tl.to(chars, { yPercent: -110, opacity: 0, stagger: 0.01, duration: 0.25, ease: 'power2.in' }, 1.0);
          tl.to('[data-stage-copy]', { opacity: 0, duration: 0.2 }, 1.0);
        } else {
          panels.forEach((p, i) => {
            gsap.from(p, { xPercent: i % 2 ? 60 : -60, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 90%', once: true } });
          });
          gsap.from(chars, { yPercent: 100, opacity: 0, stagger: 0.02, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: stageRef.current, start: 'top 80%', once: true } });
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
    return () => mm.revert();
  }, [enter, title]);

  return (
    <div id={id} className="relative">
      <section ref={stageRef} data-stage aria-labelledby={`${id}-stage-title`} className="relative overflow-hidden px-4 pb-10 pt-24 sm:px-6 lg:h-[100svh] lg:pb-0">
        <div className="mx-auto max-w-5xl text-center">
          <p data-stage-copy className="board inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-[#ffb21e]" aria-hidden="true" />
            Next station · {stage.station}
          </p>
          <h2 id={`${id}-stage-title`} className="mt-4 text-[clamp(2.4rem,6.2vw,5.75rem)] font-extrabold leading-[0.95] tracking-tight text-ink">
            <Chars text={stage.title} />
          </h2>
          <p data-stage-copy className="mx-auto mt-3 max-w-xl text-sm font-medium text-ink-body">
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

        <p data-stage-copy className="absolute inset-x-0 bottom-4 hidden text-center font-fig text-[11px] font-bold tracking-wider text-muted lg:block">
          KEEP SCROLLING · THE FULL DATA RISES NEXT ↓
        </p>
      </section>

      <div ref={sheetRef} className="sheet relative z-10 mx-auto w-[min(1400px,96%)]">
        {children}
      </div>
    </div>
  );
}
