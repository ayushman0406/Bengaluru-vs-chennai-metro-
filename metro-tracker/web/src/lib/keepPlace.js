import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { parsePlace, placeAt, scrollFor, sectionOf } from './place.js';
import { jumpTo } from './smoothScroll.js';

gsap.registerPlugin(ScrollTrigger);

const KEY = 'metro-race:place';
const TOP = { part: 0, through: 0 };
const INPUT = ['wheel', 'touchmove', 'pointerdown', 'keydown'];

const elements = () => [...document.getElementById('main').children, document.querySelector('footer')];
const measure = () =>
  elements().map((el) => {
    const { top, height } = el.getBoundingClientRect();
    return { top: top + window.scrollY, height };
  });
const px = (el, property) => parseFloat(getComputedStyle(el)[property]) || 0;
/** Where the browser itself would scroll to for a link to this element. */
const landing = (el) => el.getBoundingClientRect().top + window.scrollY - px(el, 'scrollMarginTop') - px(document.documentElement, 'scrollPaddingTop');
const here = () => (window.scrollY > 0 ? placeAt(measure(), window.scrollY + window.innerHeight / 2) : TOP);

/* Written by reloadInPlace(), and read once as the page loads: any later reload is an ordinary one. */
let saved = null;
try {
  saved = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
} catch {
  // no storage: the page starts where any other load does
}

let place = TOP;

/** Loads the page again, and comes back to where the reader was. */
export function reloadInPlace() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // as above
  }
  window.location.reload();
}

/* Fonts arriving, a phone being turned and a window being resized all re-cut the scenes, and
   rebuilding the pins loses the scroll position on the way. So the page remembers where the reader
   is and, each time its shape changes, goes back there before the next paint, until it has settled
   or the reader moves on. It starts at the top on every load, at the #section of a followed link,
   or where reloadInPlace() left off. */
export function keepPlace() {
  const main = document.getElementById('main');
  const section = sectionOf(window.location.hash);
  let settled = false;
  let loading = true; // fonts still to come
  let landed = 0;
  let width = window.innerWidth;
  let height = 0;
  /** The section of a followed link. */
  let linked = null;

  const go = () => {
    jumpTo(linked ? landing(linked) : scrollFor(place, measure(), window.innerHeight));
    landed = window.scrollY;
    width = window.innerWidth;
    height = main.offsetHeight;
  };
  const release = () => {
    settled = true;
    if (linked) place = here();
    linked = null;
  };
  // Longer than ScrollTrigger waits after a resize before it measures everything again.
  const settle = gsap.delayedCall(0.4, release).pause();
  const hold = () => {
    if (settled) return;
    go();
    if (!loading) settle.restart(true);
  };
  const onResize = () => {
    if (window.innerWidth === width && main.offsetHeight === height) return; // a phone's address bar sliding away moves nothing
    settled = false;
    hold();
  };
  const onScroll = () => {
    if (settled && Math.abs(window.scrollY - landed) > 1) place = here();
  };

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  ScrollTrigger.refresh(); // the pins must have their full length before a place can be found
  place = parsePlace(saved, elements().length) ?? TOP;
  linked = saved ? null : document.getElementById(section);
  hold();
  document.fonts.ready.then(() => {
    loading = false;
    hold();
  });

  const shape = new ResizeObserver(hold);
  shape.observe(main);
  ScrollTrigger.addEventListener('refresh', hold);
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onScroll, { passive: true });
  INPUT.forEach((type) => window.addEventListener(type, release, { passive: true }));
  return () => {
    settle.kill();
    shape.disconnect();
    ScrollTrigger.removeEventListener('refresh', hold);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', onScroll);
    INPUT.forEach((type) => window.removeEventListener(type, release));
  };
}
