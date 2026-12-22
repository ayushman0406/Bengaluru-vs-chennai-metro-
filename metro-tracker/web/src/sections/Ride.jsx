import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CITIES } from '../data/live.js';
import { RACE_ROUNDS } from '../data/race.js';
import RiseText from '../components/RiseText.jsx';
import { PINNED } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

// Scroll length of each pinned round, as a percentage of the screen: long
// enough for both numbers to arrive, be read, and leave.
const PIN = 140;
// The round's own clock, 0 to LENGTH across the pin. The numbers leave at OUT.
const LENGTH = 1.75;
const OUT = 1.4;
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
      <p data-value className="t-head t-pair figures" style={{ color }}>
        <RiseText text={value} />
      </p>
      <p data-name className="t-small mt-2 font-semibold" style={{ color: INK[code] }}>
        {CITIES[code].name}
        <span data-verdict>{leads ? ' leads' : ''}</span>
      </p>
    </div>
  );
}

/* One round: the question at the top, the two cities' numbers at the foot,
   and the two trains between them, level at first. As the numbers rise the
   leader pulls ahead by the round's margin (data-lead; three/choreography.js);
   it keeps its colour, and the other number goes grey. */
function Round({ round }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    const mm = gsap.matchMedia();
    mm.add({ pinned: PINNED, wide: '(min-width: 1024px)', reduced: '(prefers-reduced-motion: reduce)' }, (ctx) => {
      if (ctx.conditions.reduced) return;
      const cars = gsap.utils.toArray('[data-car]', root);
      if (!ctx.conditions.pinned) {
        gsap.fromTo(cars, { x: (i, el) => sideOf(el) * vw() * 0.3, opacity: 0 }, { x: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: cars[0], start: 'top 85%', once: true } });
        return;
      }
      // The question and its sentence appear only once they have risen clear of the
      // trains, so the type never crosses the picture.
      gsap.fromTo(root.querySelectorAll('[data-copy]'), { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 13%', end: 'top top', scrub: true } });
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: root, start: 'top top', end: `+=${PIN}%`, pin: true, scrub: 1.2, invalidateOnRefresh: true },
      });
      // The question has scrolled in with its section. Now both numbers rise together, a
      // character at a time from the outside edges in, while the trains pull apart.
      cars.forEach((car) => {
        const chars = gsap.utils.toArray('[data-char]', car);
        const stagger = { amount: 0.16, from: sideOf(car) < 0 ? 'start' : 'end' };
        tl.fromTo(chars, { yPercent: 118 }, { yPercent: 0, duration: 0.42, stagger, ease: 'expo.out' }, 0.05);
        tl.fromTo(car.querySelector('[data-name]'), { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, 0.12);
        tl.to(chars, { yPercent: -118, duration: 0.24, stagger: { ...stagger, amount: 0.08 }, ease: 'power2.in' }, OUT);
        tl.to(car.querySelector('[data-name]'), { opacity: 0, duration: 0.12, ease: 'none' }, OUT);
      });
      // Once the gap has opened, the leader keeps its colour and the other value settles to grey.
      const each = (selector, ...args) => {
        const found = root.querySelectorAll(selector);
        if (found.length) tl.fromTo(found, ...args);
      };
      each('[data-leads="false"] [data-value]', { color: token('--ink') }, { color: token('--muted'), duration: 0.15 }, 0.62);
      each('[data-leads="true"] [data-verdict]', { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.62);
      each('[data-tally]', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 }, 0.7);
      // Narrow screens: the numbers' band clears before the section scrolls away over the trains.
      if (!ctx.conditions.wide) tl.to(root.querySelectorAll('[data-band]'), { backgroundColor: 'rgba(20, 26, 51, 0)', duration: 0.12 }, OUT + 0.23);
      // The timeline always runs the full length of the pin, which the trains are timed against.
      tl.to({}, { duration: 0.01 }, LENGTH - 0.01);
    }, ref);
    return () => mm.revert();
  }, []);

  return (
    <section
      ref={ref}
      data-ride-stop
      data-station
      data-pin={PIN}
      data-round={round.id}
      data-lead={round.lead}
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
      <div data-band className="-mx-[var(--margin)] flex items-end justify-between gap-4 bg-ground px-[var(--margin)] pb-[5svh] pt-6 lg:mx-0 lg:bg-transparent lg:p-0">
        <City code="BLR" value={round.BLR} leads={round.winner === 'BLR'} scored={round.scored} />
        <City code="MAA" value={round.MAA} leads={round.winner === 'MAA'} scored={round.scored} />
      </div>
    </section>
  );
}

export default function Ride() {
  return (
    <div id="rounds" style={{ '--pin': `${PIN}svh` }}>
      <h2 className="sr-only">The rounds</h2>
      {RACE_ROUNDS.map((r) => (
        <div key={r.id} data-station-wrap>
          <Round round={r} />
        </div>
      ))}
    </div>
  );
}
