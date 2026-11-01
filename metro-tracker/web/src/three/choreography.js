import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PINNED } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

/* The ride. Camera framings are in scene units; trainX is the nose position
   (0 = stopped at Civic Square, TERMINUS_X = stopped at the Terminus). Every
   stop on the page ([data-ride-stop]) is a station: the train brakes into it,
   holds while that stop's facts arrive, and pulls away when they leave. */
const SHOTS = {
  desktop: {
    hero: { az: 18, el: 4, dist: 12.5, tx: -3.4, ty: 1.2, opacity: 1 },
    depart: { az: 40, el: 7, dist: 13, tx: -5, ty: 1.4, opacity: 1 },
    // Wide, dramatic framings for chapter cards.
    chapter: [
      { az: 90, el: 64, dist: 22, tx: -10.6, ty: 0, opacity: 1 },
      { az: 38, el: 24, dist: 15, tx: -5, ty: 0.3, opacity: 1 },
      { az: 150, el: 26, dist: 18, tx: -14, ty: 0.2, opacity: 1 },
    ],
    // Close framings for stations, never the same twice in a row.
    station: [
      { az: 30, el: 5, dist: 10.5, tx: -3.5, ty: 1.0, opacity: 1 },
      { az: 88, el: 3, dist: 13, tx: -6, ty: 0.9, opacity: 1 },
      { az: 5, el: 3, dist: 6, tx: -0.3, ty: 0.9, opacity: 1 },
      { az: -68, el: 4, dist: 12, tx: -5, ty: 0.9, opacity: 1 },
      { az: 140, el: 9, dist: 12, tx: -16, ty: 0.8, opacity: 1 },
      { az: 60, el: 14, dist: 11, tx: -4, ty: 0.6, opacity: 1 },
      { az: -18, el: 3, dist: 7.5, tx: -1.2, ty: 0.9, opacity: 1 },
      { az: 112, el: 4, dist: 14, tx: -12, ty: 0.9, opacity: 1 },
    ],
    terminus: { az: 30, el: 5, dist: 13, tx: -4.5, ty: 1.7, opacity: 1 },
    room: { az: 70, el: 30, dist: 30, tx: -10, ty: 0, opacity: 0.3 },
  },
};
// Narrow screens: same shots pulled back, so the train sits in the gap above the cards.
const each = (set, fn) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k, Array.isArray(v) ? v.map(fn) : fn(v)]));
SHOTS.mobile = each(SHOTS.desktop, (s) => ({ ...s, dist: s.dist + 12, ty: s.ty - 0.4 }));
// The opening frame drops the train into the gap below the scores (shiftY is a fraction of the screen).
SHOTS.mobile.hero = { az: 24, el: 6, dist: 24, tx: -5, ty: 0.35, opacity: 1, shiftY: 0.13 };
// Every shot states its shift, so tweening between any two of them is well defined.
SHOTS.desktop = each(SHOTS.desktop, (s) => ({ shiftY: 0, ...s }));
SHOTS.mobile = each(SHOTS.mobile, (s) => ({ shiftY: 0, ...s }));

const ARRIVAL_X = -62;
const TERMINUS_X = 170;
const FIRST_STOP_X = 10;
const STOP_SPACING = 12;
const CREEP = 1.2; // how far the train edges forward while a stop is on screen

export function choreograph(scene, { reduced }) {
  const s = scene.state;
  const dirty = () => scene.markDirty();
  const tick = () => scene.render();
  gsap.ticker.add(tick);

  const mm = gsap.matchMedia();

  mm.add(
    { desktop: '(min-width: 1024px)', mobile: '(max-width: 1023px)', pinned: PINNED, reduced: '(prefers-reduced-motion: reduce)' },
    (ctx) => {
      const { desktop, pinned } = ctx.conditions;
      const shots = desktop ? SHOTS.desktop : SHOTS.mobile;

      if (ctx.conditions.reduced) {
        // One still frame at the station, doors open, dimmed while the facts are read.
        Object.assign(s, shots.hero, { trainX: 0, doors: 1 });
        dirty();
        ScrollTrigger.create({
          trigger: '#chapter-scale',
          start: 'top 60%',
          endTrigger: '#terminus',
          end: 'top 60%',
          onToggle: (self) => {
            s.opacity = self.isActive ? 0.25 : 1;
            dirty();
          },
        });
        return undefined;
      }

      // Slow, heavy scrubbing: the scene catches up with the scroll over ~1.5 s.
      const scrub = { scrub: 1.5, invalidateOnRefresh: true };
      const tween = (from, to, trigger, ease = 'power1.inOut') =>
        gsap.fromTo(s, { ...from }, { ...to, ease, immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, ...trigger } });

      // Arrival: the train glides into Civic Square, stops, and opens its doors.
      const intro = gsap.timeline({ onUpdate: dirty });
      intro
        .fromTo(s, { ...shots.hero, trainX: ARRIVAL_X, doors: 0, az: shots.hero.az + 16, dist: shots.hero.dist + 5 }, { ...shots.hero, trainX: 0, duration: 4.2, ease: 'power3.out' })
        .to(s, { doors: 1, duration: 1.4, ease: 'power2.inOut' }, '-=0.3');
      // Opened mid-page (a #section link): skip straight to the parked frame.
      if (window.scrollY > 10) intro.progress(1);

      // Departure: the doors close, the scoreboard steps back and the train pulls out.
      const depart = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: dirty,
        scrollTrigger: { trigger: '#scorecard', start: 'top top', end: desktop ? '+=90%' : 'bottom top', pin: desktop, ...scrub, onEnter: () => intro.progress(1) },
      });
      depart
        .fromTo(s, { doors: 1 }, { doors: 0, duration: 0.3, immediateRender: false })
        .fromTo(s, { trainX: 0 }, { trainX: 4, duration: 0.7, ease: 'power2.in', immediateRender: false }, 0.3)
        .fromTo(s, { ...shots.hero }, { ...shots.depart, duration: 1, immediateRender: false }, 0);
      if (desktop) depart.to('[data-hero-board]', { opacity: 0.12, scale: 0.94, duration: 0.6 }, 0.35);

      // Every stop is a station.
      let prev = shots.depart;
      let prevX = 4;
      let c = 0;
      let k = 0;
      document.querySelectorAll('[data-ride-stop]').forEach((stop, i) => {
        const isChapter = !stop.hasAttribute('data-station');
        const shot = isChapter ? shots.chapter[c++ % shots.chapter.length] : shots.station[k++ % shots.station.length];
        const x = FIRST_STOP_X + i * STOP_SPACING;
        // Pull away from the last stop and brake into this one.
        const arrive = pinned ? 'top top' : 'top 25%';
        tween(prev, shot, { trigger: stop, start: 'top bottom', end: arrive });
        gsap.fromTo(s, { trainX: prevX }, { trainX: x, ease: 'power2.inOut', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: stop, start: 'top bottom', end: arrive } });
        prev = shot;
        prevX = x;
        if (pinned) {
          // While the stop is pinned: the train edges forward and the camera drifts.
          const pin = Number(stop.dataset.pin) || 200;
          const drift = { ...shot, az: shot.az + (i % 2 ? -9 : 9) };
          tween(shot, drift, { trigger: stop, start: 'top top', end: `+=${pin}%` }, 'none');
          gsap.fromTo(s, { trainX: x }, { trainX: x + CREEP, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: stop, start: 'top top', end: `+=${pin}%` } });
          prev = drift;
          prevX = x + CREEP;
        }
      });

      // The Terminus: the train arrives and opens its doors for the verdict.
      tween(prev, shots.terminus, { trigger: '#terminus', start: 'top bottom', end: 'top top' });
      gsap.fromTo(s, { trainX: prevX }, { trainX: TERMINUS_X, ease: 'power3.out', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#terminus', start: 'top bottom', end: 'top 15%' } });
      gsap.fromTo(s, { doors: 0 }, { doors: 1, ease: 'power2.inOut', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#terminus', start: 'top 15%', end: 'top -15%' } });

      // The data room: the train steps back behind the tables.
      tween(shots.terminus, shots.room, { trigger: '#data-room', start: 'top bottom', end: 'top 40%' });

      // Pointer parallax on the opening frame only; additive and fine pointers only.
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const toX = gsap.quickTo(s, 'px', { duration: 1.4, ease: 'power3.out', onUpdate: dirty });
        const toY = gsap.quickTo(s, 'py', { duration: 1.4, ease: 'power3.out', onUpdate: dirty });
        const onMove = (e) => {
          if (window.scrollY > window.innerHeight * 0.5) return;
          toX((e.clientX / window.innerWidth - 0.5) * -6);
          toY((e.clientY / window.innerHeight - 0.5) * 3);
        };
        const reset = () => {
          toX(0);
          toY(0);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('blur', reset);
        document.documentElement.addEventListener('pointerleave', reset);
        return () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('blur', reset);
          document.documentElement.removeEventListener('pointerleave', reset);
        };
      }
      return undefined;
    },
  );

  // The hero pin is created after the station pins but sits above them: sort, then re-measure.
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  return () => {
    mm.revert();
    gsap.ticker.remove(tick);
  };
}
