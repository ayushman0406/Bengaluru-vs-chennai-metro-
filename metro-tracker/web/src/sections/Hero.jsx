import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CITIES, SCORE } from '../data/live.js';
import { CHECKED, MEASURES_CAP, SCORE_LEAD } from '../data/race.js';
import { PINNED } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

/* One row of the scoreboard: the city's name at the left margin, its score at
   the right, both rising from behind their own baseline on load. */
function Row({ code, score, second }) {
  return (
    <span data-row className={`flex items-baseline justify-between gap-6 ${code === 'BLR' ? 'text-blr' : 'text-maa'}`}>
      <span className={`mask rise-on-load ${second ? 'second' : ''}`}>
        <span>
          <span data-sink>{CITIES[code].name}</span>
        </span>
      </span>
      <span className={`mask rise-on-load ${second ? 'second' : ''}`}>
        <span>
          <span data-sink>{score}</span>
        </span>
      </span>
    </span>
  );
}

/* The first screen is the scoreboard. The two cities sit at the top and the
   foot of the screen, and their two trains run between them, as far apart as the
   score is. */
export default function Hero() {
  const ref = useRef(null);

  // On the way out the board closes where it stands: each row sinks back behind its
  // baseline, held against the scroll, so no name is ever dragged across the trains.
  // What has left is hidden outright: its button must not take the focus unseen.
  // Where the trains scroll with the page, the board simply goes with them.
  useEffect(() => {
    const mm = gsap.matchMedia(ref);
    mm.add(PINNED, () => {
      const root = ref.current;
      const close = 0.3; // of the first screen's height
      const travel = () => root.offsetHeight * close;
      gsap
        .timeline({ defaults: { ease: 'none', immediateRender: false }, scrollTrigger: { trigger: root, start: 'top top', end: () => `+=${travel()}`, scrub: true, invalidateOnRefresh: true } })
        .fromTo('[data-row]', { y: 0 }, { y: travel, duration: 1 }, 0)
        .fromTo('[data-sink]', { yPercent: 0 }, { yPercent: 132, duration: 0.8, ease: 'power1.in', stagger: 0.05 }, 0)
        .fromTo('[data-foot]', { y: 0, autoAlpha: 1 }, { y: travel, autoAlpha: 0, duration: 0.55 }, 0)
        .set('[data-sink]', { opacity: 0 }, 1);
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={ref} id="top" data-lead={SCORE_LEAD} aria-labelledby="race-title" className="page-x relative flex h-[100svh] min-h-[560px] flex-col pb-[4svh] pt-[calc(var(--bar)+3svh)]">
      <h1 id="race-title" className="t-display figures flex flex-1 flex-col justify-between">
        <Row code="BLR" score={SCORE.blr} />
        <span className="sr-only"> versus </span>
        <Row code="MAA" score={SCORE.maa} second />
        <span className="sr-only">: the metro race</span>
      </h1>
      <div className="fade-on-load mt-[4svh]">
        <div data-foot className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <p className="t-lead max-w-[46ch]">
            {MEASURES_CAP} measures of who builds faster, keeps to time and spends less. Figures checked {CHECKED}; the trains are illustrative 3D models.
          </p>
          <a href="#rounds" className="button shrink-0">
            See the rounds
          </a>
        </div>
      </div>
    </section>
  );
}
