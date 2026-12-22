import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* A giant VS behind the first screen: it fills the space between the two rows of
   the scoreboard and runs under them, and the 3D train races across in front of
   it. It sits in the fixed layer under the canvas. V arrives from the left and S
   from the right; as the page moves on they split back to their edges.
   Decorative: the heading already reads "Bengaluru versus Chennai". */
export default function Versus() {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    const title = document.getElementById('race-title');
    if (!root || !title) return undefined;

    // Centre the mark on the gap between the two rows, large enough to show round the train.
    const fit = () => {
      const rows = title.querySelectorAll(':scope > span:not(.sr-only)');
      if (rows.length < 2) return;
      const top = rows[0].getBoundingClientRect().bottom + window.scrollY;
      const bottom = rows[1].getBoundingClientRect().top + window.scrollY;
      const size = Math.min(window.innerHeight * 0.8, window.innerWidth * 0.62);
      root.style.setProperty('--vs-y', `${(top + bottom) / 2}px`);
      root.style.setProperty('--vs-size', `${size}px`);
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
      <p className="versus-mark">
        <span data-letter className="versus-v">
          <span>V</span>
        </span>
        <span data-letter className="versus-s">
          <span>S</span>
        </span>
      </p>
    </div>
  );
}
