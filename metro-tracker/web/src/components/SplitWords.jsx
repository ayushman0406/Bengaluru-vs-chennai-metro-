import { Fragment, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* Word-by-word heading reveal. The full text stays in the accessible name and is
   visible without JavaScript; the split words are decorative and aria-hidden.

   On scroll, the first half of the line travels in from the left edge and the
   second half from the right, tied to the scroll so the reader sets the pace.
   Without onScroll (the opening headline) the words slide up into place once,
   inside their own masks. */
export default function SplitWords({ text, as: Tag = 'span', className = '', delay = 0, onScroll = true }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const words = el.querySelectorAll('[data-word]');
    const ctx = gsap.context(() => {
      if (onScroll) {
        gsap.fromTo(
          words,
          { x: (i, w) => Number(w.dataset.side) * Math.min(window.innerWidth * 0.4, 560), opacity: 0 },
          {
            x: 0,
            opacity: 1,
            ease: 'power3.out',
            stagger: { each: 0.05, from: 'edges' },
            scrollTrigger: { trigger: el, start: 'top 100%', end: 'top 50%', scrub: 1, invalidateOnRefresh: true },
          },
        );
      } else {
        gsap.fromTo(words, { xPercent: (i) => (i % 2 ? 1 : -1) * 115, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.4, delay, ease: 'expo.out', stagger: 0.09 });
      }
    }, el);
    return () => ctx.revert();
  }, [text, delay, onScroll]);

  if (typeof text !== 'string') return <Tag className={className}>{text}</Tag>;
  const words = text.split(' ');
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span aria-hidden="true" className={`inline-block pb-[0.08em] align-bottom ${onScroll ? '' : 'overflow-hidden'}`}>
            <span data-word data-side={i < words.length / 2 ? -1 : 1} className="inline-block will-change-transform">
              {w}
            </span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  );
}
