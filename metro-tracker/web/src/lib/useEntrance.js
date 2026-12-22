import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

/* The parts of a section arrive once: every [data-enter] inside the returned ref rises 24px into
   place as it comes into view. Parts that come into view together arrive in reading order, 80ms
   apart, or closer when there are many, so that the last starts within 0.4s. Each part waits only
   for itself: a reader who jumps into the middle of a long section finds it there. Content stays
   visible without JavaScript or under reduced motion. */
export default function useEntrance() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = gsap.context(() => {}, ref);
    const parts = [...ref.current.querySelectorAll('[data-enter]')];
    ctx.add(() => gsap.set(parts, { y: 24, opacity: 0 }));
    const seen = new IntersectionObserver(
      (entries) => {
        const arriving = entries.filter((e) => e.isIntersecting).map((e) => e.target);
        if (!arriving.length) return;
        arriving.forEach((part) => seen.unobserve(part));
        ctx.add(() => gsap.to(arriving, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: Math.min(0.08, 0.4 / arriving.length) }));
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    parts.forEach((part) => seen.observe(part));
    return () => {
      seen.disconnect();
      ctx.revert();
    };
  }, []);
  return ref;
}
