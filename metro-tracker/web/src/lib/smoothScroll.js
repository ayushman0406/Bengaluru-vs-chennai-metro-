import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

/* Lenis is the page's only smooth-scroll engine, driven by GSAP's ticker so
   ScrollTrigger and the scroll position never disagree. Off under reduced motion. */
export function startSmoothScroll() {
  // The ride starts at Civic Square on every load, unless a #section link was followed.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!window.location.hash) window.scrollTo(0, 0);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  lenis = new Lenis({ lerp: 0.1, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  // Section heights change after fonts load and the lazy chart mounts.
  let pending = null;
  const ro = new ResizeObserver(() => {
    pending?.kill();
    pending = gsap.delayedCall(0.2, () => ScrollTrigger.refresh());
  });
  const main = document.getElementById('main');
  if (main) ro.observe(main);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return () => {
    ro.disconnect();
    pending?.kill();
    gsap.ticker.remove(raf);
    lenis.destroy();
    lenis = null;
  };
}

/* Current scroll velocity in px per frame (0 without Lenis). */
export function scrollVelocity() {
  return lenis ? lenis.velocity : 0;
}

/* Scroll to an element, through Lenis when it is running. */
export function scrollToElement(el) {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0 });
  else el.scrollIntoView({ block: 'start' });
}
