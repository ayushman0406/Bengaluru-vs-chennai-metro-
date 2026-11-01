import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* The parts of a section arrive once, in reading order: every [data-enter]
   inside the returned ref rises 24px into place, 80ms apart, as the section
   comes into view. Content stays visible without JavaScript or under reduced motion. */
export default function useEntrance({ start = 'top 78%' } = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context(() => {
      const parts = gsap.utils.toArray('[data-enter]', root);
      if (!parts.length) return;
      gsap.fromTo(
        parts,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: root, start, once: true } },
      );
    }, root);
    return () => ctx.revert();
  }, [start]);
  return ref;
}
