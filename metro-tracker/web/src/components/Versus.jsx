import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { WIDE } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

/* A giant VS behind the first screen, with the two 3D trains racing in between:
   V in Bengaluru's colour beside Bengaluru's train, S in Chennai's beside
   Chennai's. On a tall screen the letters stand above the trains instead. They sit
   in the fixed layer under the canvas. V arrives from the left and S from the
   right; as the page moves on they split back to their edges.
   Decorative: the heading already reads "Bengaluru versus Chennai". */
export default function Versus() {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    const title = document.getElementById('race-title');
    if (!root || !title) return undefined;

    // Fill the gap between the two rows on either side of the trains, or its upper part on a tall screen.
    const fit = () => {
      const rows = title.querySelectorAll(':scope > span:not(.sr-only)');
      if (rows.length < 2) return;
      const top = rows[0].getBoundingClientRect().bottom + window.scrollY;
      const gap = rows[1].getBoundingClientRect().top + window.scrollY - top;
      const width = window.innerWidth;
      const beside = window.matchMedia(WIDE).matches;
      const size = beside ? Math.min(gap * 1.7, width * 0.4) : Math.min(gap * 0.66, width * 0.62);
      root.style.setProperty('--vs-y', `${top + gap * (beside ? 0.5 : 0.25)}px`);
      root.style.setProperty('--vs-size', `${size}px`);
      root.style.setProperty('--vs-out', `${beside ? width * 0.335 : size * 0.36}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(title);
    document.fonts?.ready.then(fit);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      const [v, s] = root.querySelectorAll('[data-letter]');
      const split = reduced ? { opacity: 0 } : { opacity: 0, xPercent: (i) => (i === 0 ? -60 : 60) };
      // The trigger is passed as an element: selectors inside this context only look within the VS layer.
      const hero = document.getElementById('top');
      gsap.fromTo([v, s], { opacity: 1, xPercent: 0 }, { ...split, ease: 'power2.in', immediateRender: false, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 35%', scrub: 1, invalidateOnRefresh: true } });
    }, root);

    return () => {
      ro.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={ref} className="versus pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <span className="versus-mark versus-v">
        <span data-letter>
          <span>V</span>
        </span>
      </span>
      <span className="versus-mark versus-s">
        <span data-letter>
          <span>S</span>
        </span>
      </span>
    </div>
  );
}
