import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

/* Lenis is the page's only smooth-scroll engine, driven by GSAP's ticker so
   ScrollTrigger and the scroll position never disagree. Off under reduced motion. */
export function startSmoothScroll() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  // A low lerp and a lighter wheel make the ride glide rather than jump.
  lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.8, anchors: true });
  if (import.meta.env.DEV) window.__lenis = lenis;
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

/* Go to a height of the page at once, with Lenis in step when it is running. */
export function jumpTo(y) {
  if (!lenis) return window.scrollTo(0, y);
  lenis.resize(); // the page may have just changed height
  lenis.scrollTo(y, { immediate: true, force: true });
}

/* Scroll to an element, through Lenis when it is running. */
export function scrollToElement(el) {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0 });
  else el.scrollIntoView({ block: 'start' });
}
