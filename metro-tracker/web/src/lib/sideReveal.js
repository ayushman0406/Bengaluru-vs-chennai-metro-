import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const BLOCKS = '.card, .hairline, .hairline-card, .spotlight-card, .glass-panel, table, header, h3, figure, .recharts-responsive-container, [data-reveal]';

/* Scrubs every content block inside `root` in from the side it sits on:
   blocks left of centre come from the left, right of centre from the right,
   full-width blocks alternate. Nested blocks ride with their parent.
   Watches for late content (the lazily loaded chart) and picks it up too.
   Returns a cleanup function. Does nothing under reduced motion. */
export function sideReveal(root, { distance = 0.32 } = {}) {
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const tweens = [];
  let alternate = 0;

  const scan = () => {
    const box = root.getBoundingClientRect();
    const mid = box.left + box.width / 2;
    const all = Array.from(root.querySelectorAll(BLOCKS));
    for (const el of all) {
      if (el.dataset.sr) continue;
      const parent = el.parentElement?.closest(BLOCKS);
      if (parent && root.contains(parent)) continue;
      el.dataset.sr = '1';
      const r = el.getBoundingClientRect();
      const wide = r.width > box.width * 0.7;
      const side = wide ? (alternate++ % 2 ? 1 : -1) : r.left + r.width / 2 < mid ? -1 : 1;
      const dx = Math.min(window.innerWidth * distance, 520) * side;
      tweens.push(
        gsap.fromTo(
          el,
          { x: dx, opacity: 0, rotateY: side * -14, transformPerspective: 1200, transformOrigin: side < 0 ? '0% 50%' : '100% 50%' },
          { x: 0, opacity: 1, rotateY: 0, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 66%', scrub: 0.6 } },
        ),
      );
    }
  };

  scan();
  let pending = null;
  const mo = new MutationObserver(() => {
    pending?.kill();
    pending = gsap.delayedCall(0.15, () => {
      scan();
      ScrollTrigger.refresh();
    });
  });
  mo.observe(root, { childList: true, subtree: true });

  return () => {
    mo.disconnect();
    pending?.kill();
    for (const t of tweens) {
      t.scrollTrigger?.kill();
      t.kill();
    }
    root.querySelectorAll('[data-sr]').forEach((el) => {
      delete el.dataset.sr;
      gsap.set(el, { clearProps: 'transform,opacity' });
    });
  };
}
