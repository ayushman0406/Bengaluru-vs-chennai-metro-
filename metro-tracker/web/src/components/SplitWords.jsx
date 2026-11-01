import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* Word-by-word heading reveal. The full text stays in the accessible name and is
   visible without JavaScript; the split words are decorative and aria-hidden. */
export default function SplitWords({ text, as: Tag = 'span', className = '', delay = 0, onScroll = true }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const words = el.querySelectorAll('[data-word]');
    const ctx = gsap.context(() => {
      // Words sweep in sideways inside their masks, alternating left and right.
      gsap.fromTo(
        words,
        { xPercent: (i) => (i % 2 ? 1 : -1) * 115, opacity: 0 },
        {
          xPercent: 0,
          opacity: 1,
          duration: 0.9,
          delay,
          ease: 'power4.out',
          stagger: 0.055,
          scrollTrigger: onScroll ? { trigger: el, start: 'top 85%', once: true } : undefined,
        },
      );
    }, el);
    return () => ctx.revert();
  }, [text, delay, onScroll]);

  if (typeof text !== 'string') return <Tag className={className}>{text}</Tag>;
  const words = text.split(' ');
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span data-word className="inline-block will-change-transform">
            {w}
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
