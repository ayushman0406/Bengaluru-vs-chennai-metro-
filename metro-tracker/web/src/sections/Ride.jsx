import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CITIES } from '../data/overview.js';
import { RACE_ROUNDS } from '../data/race.js';
import FlapText, { flap } from '../components/FlapText.jsx';
import { PINNED } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

// Scroll length of each pinned round, as a percentage of the screen: long
// enough for both numbers to arrive, be read, and leave.
const PIN = 140;
const vw = () => window.innerWidth;
const sideOf = (el) => Number(el.dataset.side) || 1;
const INK = { BLR: 'var(--blr)', MAA: 'var(--maa)' };
const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function City({ code, value, leads, scored }) {
  const right = code === 'MAA';
  // A round shown for information keeps both numbers in the ink; nobody leads it.
  const color = !scored ? 'var(--ink)' : leads ? INK[code] : 'var(--muted)';
  return (
    <div data-car data-side={right ? 1 : -1} data-leads={!scored ? 'none' : leads ? 'true' : 'false'} className={right ? 'text-right' : ''}>
      <p data-value className="t-head figures" style={{ color }}>
        <FlapText text={value} />
      </p>
      <p className="t-small mt-2 font-semibold" style={{ color: INK[code] }}>
        {CITIES[code].name}
        <span data-verdict>{leads ? ' leads' : ''}</span>
      </p>
    </div>
  );
}

/* One round: the question at the top, the two cities' numbers at the foot,
   and the train full width between them. Bengaluru arrives from the left,
   Chennai from the right; the leader keeps its colour, the other goes grey. */
function Round({ round }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    const mm = gsap.matchMedia();
    mm.add({ pinned: PINNED, wide: '(min-width: 1024px)', reduced: '(prefers-reduced-motion: reduce)' }, (ctx) => {
      if (ctx.conditions.reduced) return;
      const cars = gsap.utils.toArray('[data-car]', root);
      if (!ctx.conditions.pinned) {
        gsap.fromTo(cars, { x: (i, el) => sideOf(el) * vw() * 0.3, opacity: 0 }, { x: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: cars[0], start: 'top 85%', once: true, onEnter: () => cars.forEach(flap) } });
        return;
      }
      // The question and its sentence appear only once they have risen clear of the
      // train, so the type never crosses the picture.
      gsap.fromTo(root.querySelectorAll('[data-copy]'), { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 20%', end: 'top 2%', scrub: true } });
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: root, start: 'top top', end: `+=${PIN}%`, pin: true, scrub: 1.2, invalidateOnRefresh: true },
      });
      // The question has scrolled in with its section; now each city arrives from its
      // own side: sliding in across a wide screen, wiped in from its edge on a narrow one.
      const hidden = (car) => (sideOf(car) < 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)');
      const enter = (car) => (ctx.conditions.wide ? { x: () => sideOf(car) * vw() * 0.55, opacity: 0 } : { clipPath: hidden(car) });
      const rest = ctx.conditions.wide ? { x: 0, opacity: 1 } : { clipPath: 'inset(0% 0% 0% 0%)' };
      cars.forEach((car, i) => {
        const at = 0.05 + i * 0.12;
        tl.fromTo(car, enter(car), { ...rest, duration: 0.5, ease: 'expo.out' }, at);
        tl.call(() => flap(car), null, at + 0.2);
      });
      // The leader keeps its colour; the other value settles to grey.
      tl.fromTo(root.querySelectorAll('[data-leads="false"] [data-value]'), { color: token('--ink') }, { color: token('--muted'), duration: 0.15 }, 0.6);
      tl.fromTo(root.querySelectorAll('[data-leads="true"] [data-verdict]'), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.6);
      tl.fromTo('[data-tally]', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 }, 0.7);
      tl.to({}, { duration: 0.45 });
      // The numbers leave the way they came; the question scrolls away with its section.
      const out = 1.4;
      cars.forEach((car) => tl.to(car, { ...enter(car), duration: 0.35, ease: 'power3.in' }, out));
      // Narrow screens: the numbers' band clears before the section scrolls away over the train.
      if (!ctx.conditions.wide) tl.to('[data-band]', { backgroundColor: 'rgba(20, 26, 51, 0)', duration: 0.2 }, out + 0.2);
    }, ref);
    return () => mm.revert();
  }, []);

  return (
    <section
      ref={ref}
      data-ride-stop
      data-station
      data-pin={PIN}
      aria-labelledby={`${round.id}-q`}
      className="page-x relative flex min-h-[560px] flex-col justify-between overflow-hidden pt-[calc(var(--bar)+4svh)] lg:pb-[5svh] [@media(min-height:520px)]:h-[100svh]"
    >
      <div className="flex items-start justify-between gap-10">
        <div data-copy>
          <h3 id={`${round.id}-q`} className="t-head max-w-[16ch]">
            {round.question}
          </h3>
          <p data-sentence className="t-body mt-5 max-w-[46ch]">
            {round.sentence} {round.rule}
          </p>
        </div>
        <p data-tally className="t-small hidden shrink-0 text-right lg:block">
          {round.scored ? 'Score after this round' : 'Not scored. Score so far'}
          <span className="t-lead figures mt-1 block">
            <span className="text-blr">Bengaluru {round.tally.BLR}</span>, <span className="text-maa">Chennai {round.tally.MAA}</span>
          </span>
        </p>
      </div>
      {/* On narrow screens the two numbers sit on a band of their own, so the track
          running towards the camera passes behind them. */}
      <div data-band className="-mx-[var(--margin)] grid grid-cols-2 items-end gap-6 bg-ground px-[var(--margin)] pb-[5svh] pt-6 lg:mx-0 lg:bg-transparent lg:p-0">
        <City code="BLR" value={round.BLR} leads={round.winner === 'BLR'} scored={round.scored} />
        <City code="MAA" value={round.MAA} leads={round.winner === 'MAA'} scored={round.scored} />
      </div>
    </section>
  );
}

export default function Ride() {
  return (
    <div id="rounds">
      <h2 className="sr-only">The rounds</h2>
      {RACE_ROUNDS.map((r) => (
        <div key={r.id} data-station-wrap>
          <Round round={r} />
        </div>
      ))}
    </div>
  );
}
