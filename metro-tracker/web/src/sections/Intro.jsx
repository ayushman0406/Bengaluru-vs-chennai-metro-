import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INTRO_TITLE, LATEST } from '../data/race.js';
import { PINNED } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

/* A heading that captions the trains running below it. Its words appear only as
   they rise clear of the trains, which are still sweeping down the screen. Where the
   trains scroll with the page nothing crosses the words, and they are simply there. */
export default function Intro() {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    const mm = gsap.matchMedia(root);
    mm.add(PINNED, () => {
      gsap.fromTo(
        gsap.utils.toArray('[data-enter]', root),
        { y: 32, opacity: 0 },
        { y: 0, opacity: 1, ease: 'power2.out', stagger: 0.12, scrollTrigger: { trigger: root, start: 'top 18%', end: 'top top', scrub: 0.3 } },
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={ref} id="intro" aria-labelledby="intro-title" className="page-x relative h-[100svh] min-h-[560px] pt-[calc(var(--bar)+9svh)]">
      <div className="grid grid-cols-12 gap-x-6 gap-y-7">
        <h2 id="intro-title" data-enter className="t-head col-span-12 max-w-[13ch] lg:col-span-7">
          {INTRO_TITLE}
        </h2>
        <div className="col-span-12 flex flex-col gap-4 sm:flex-row sm:gap-12 lg:col-span-4 lg:col-start-9 lg:flex-col lg:gap-5 lg:self-end">
          <p data-enter className="t-body max-w-[30ch] text-ink">
            {LATEST.MAA}
          </p>
          <p data-enter className="t-body max-w-[30ch] text-ink">
            {LATEST.BLR}
          </p>
        </div>
      </div>
    </section>
  );
}
