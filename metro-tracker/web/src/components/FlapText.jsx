import gsap from 'gsap';

/* A value that settles like a station departure board. The real text is always in
   the DOM (sr-only); the visible characters are decorative and flicker through
   digits before landing on the true figure. */
export default function FlapText({ text, className = '' }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" data-flap>
        {[...text].map((ch, i) => (
          <span key={i} data-final={ch} className={/\d/.test(ch) ? 'inline-block min-w-[0.6em] text-center' : 'inline-block'}>
            {ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </span>
    </span>
  );
}

/* Runs the flip on every FlapText inside `root`. Safe to call repeatedly. */
export function flap(root) {
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-final]').forEach((el, i) => {
    const final = el.dataset.final;
    if (!/\d/.test(final)) return;
    gsap.killTweensOf(el);
    const state = { t: 0 };
    gsap.to(state, {
      t: 1,
      duration: 0.45 + i * 0.04,
      ease: 'none',
      onUpdate: () => {
        el.textContent = state.t < 1 ? String(Math.floor(Math.random() * 10)) : final;
      },
      onComplete: () => {
        el.textContent = final;
      },
    });
  });
}
