import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* Departure-board band between chapters. Two lines of oversized type slide in
   opposite directions as the band passes through the viewport. */
export default function NextStation({ label, detail }) {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context(() => {
      const st = { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 0.6 };
      gsap.fromTo('[data-row="a"]', { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: st });
      gsap.fromTo('[data-row="b"]', { xPercent: -28 }, { xPercent: 0, ease: 'none', scrollTrigger: st });
    }, ref);
    return () => ctx.revert();
  }, []);

  const words = Array.from({ length: 4 }, () => `Next station · ${label} · `).join('');
  const sub = Array.from({ length: 6 }, () => `${detail}  ●  `).join('');

  return (
    <div ref={ref} className="board relative z-10 overflow-hidden py-6 sm:py-8" role="note" aria-label={`Next station: ${label}. ${detail}`}>
      <div aria-hidden="true" className="whitespace-nowrap">
        <p data-row="a" className="text-[clamp(2.5rem,8vw,7rem)] font-medium leading-none">
          {words}
        </p>
        <p data-row="b" className="board-outline mt-2 text-[clamp(1.25rem,3vw,2.5rem)] font-medium leading-none">
          {sub}
        </p>
      </div>
    </div>
  );
}
