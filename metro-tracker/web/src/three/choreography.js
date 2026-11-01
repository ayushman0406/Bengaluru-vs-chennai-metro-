import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PINNED } from '../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

/* The ride, with the train close enough to fill the screen. Camera framings are
   in scene units; trainX is the nose position. shiftX/shiftY move the whole
   picture by a fraction of the screen, so the train can sit in the gap a
   layout leaves for it. Each round ([data-ride-stop]) is a stop: the train
   brakes into it, edges forward while it is pinned, and pulls away after. */
const BASE = { shiftX: 0, shiftY: 0, opacity: 1 };
const shot = (s) => ({ ...BASE, ...s });

const SHOTS = {
  desktop: {
    // Between the two rows of the scoreboard.
    hero: shot({ az: 24, el: 2.5, dist: 9.6, tx: -3.6, ty: 0.95, shiftY: -0.05 }),
    // Full width below the intro's heading, running off the foot of the screen.
    panorama: shot({ az: 84, el: 3, dist: 9.5, tx: -6.5, ty: 0.95, shiftY: 0.24 }),
    // Close framings for the rounds, never the same twice in a row. Side-on and
    // head-on only, so the track never runs behind either city's number.
    round: [
      shot({ az: 70, el: 6, dist: 11, tx: -5, ty: 0.85, shiftY: 0.09 }),
      shot({ az: 90, el: 3, dist: 10.5, tx: -9, ty: 0.9, shiftY: 0.09 }),
      shot({ az: 8, el: 4, dist: 7.6, tx: -0.4, ty: 0.85, shiftY: 0.09 }),
      shot({ az: -72, el: 6, dist: 11, tx: -5, ty: 0.85, shiftY: 0.09 }),
      shot({ az: 116, el: 8, dist: 12, tx: -13, ty: 0.85, shiftY: 0.09 }),
      shot({ az: 66, el: 20, dist: 11.5, tx: -4.5, ty: 0.6, shiftY: 0.08 }),
      shot({ az: -10, el: 4, dist: 8.4, tx: -1.0, ty: 0.85, shiftY: 0.09 }),
      shot({ az: 100, el: 4, dist: 12, tx: -11, ty: 0.9, shiftY: 0.09 }),
    ],
    // The nose in the left half, beside the timetable controls.
    plate: shot({ az: 14, el: 5, dist: 8.8, tx: -0.6, ty: 0.85, shiftX: -0.25 }),
  },
};

// Narrow screens: pulled back for the taller frame, and placed in each layout's gap.
const pull = (s, extra) => ({ ...s, dist: s.dist * 1.55, ...extra });
SHOTS.mobile = {
  hero: shot({ az: 30, el: 4, dist: 11.5, tx: -2.4, ty: 0.9, shiftY: -0.05 }),
  panorama: pull(SHOTS.desktop.panorama, { shiftY: 0.2 }),
  round: [
    shot({ az: 10, el: 3, dist: 7.4, tx: -0.8, ty: 0.85, shiftY: 0.13 }),
    shot({ az: -10, el: 5, dist: 7.7, tx: -0.8, ty: 0.82, shiftY: 0.13 }),
    shot({ az: 4, el: 2, dist: 6.5, tx: -0.3, ty: 0.85, shiftY: 0.13 }),
    shot({ az: -14, el: 8, dist: 8.3, tx: -1, ty: 0.72, shiftY: 0.12 }),
    shot({ az: 14, el: 7, dist: 8.3, tx: -1, ty: 0.75, shiftY: 0.12 }),
    shot({ az: 8, el: 14, dist: 9.0, tx: -1.2, ty: 0.6, shiftY: 0.12 }),
    shot({ az: -6, el: 3, dist: 7.1, tx: -0.5, ty: 0.85, shiftY: 0.13 }),
    shot({ az: 12, el: 3, dist: 7.9, tx: -0.9, ty: 0.85, shiftY: 0.13 }),
  ],
  plate: pull(SHOTS.desktop.plate, { shiftX: 0, shiftY: -0.26, dist: 8.8 * 1.2 }),
};

const ARRIVAL_X = -58;
const FIRST_STOP_X = 12;
const STOP_SPACING = 12;
const CREEP = 1.0; // how far the train edges forward while a round is on screen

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

      if (ctx.conditions.reduced || reduced) {
        // One still frame, shown only where the page leaves room for the train.
        Object.assign(s, shots.hero, { trainX: 0, doors: 1 });
        dirty();
        const hide = (self) => {
          s.opacity = self.isActive ? 0 : 1;
          dirty();
        };
        ScrollTrigger.create({ trigger: '#flips', start: 'top 60%', endTrigger: '#timetables', end: 'top 60%', onToggle: hide });
        ScrollTrigger.create({ trigger: '#deadlines', start: 'top 60%', endTrigger: 'footer', end: 'bottom bottom', onToggle: hide });
        return undefined;
      }

      const scrub = { scrub: 1.4, invalidateOnRefresh: true };
      // Every camera move, in the order it happens down the page.
      const moves = [];
      const keep = (t) => (moves.push(t), t);
      const tween = (from, to, trigger, ease = 'power1.inOut') =>
        keep(gsap.fromTo(s, { ...from }, { ...to, ease, immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, ...trigger } }));
      const move = (from, to, trigger, ease = 'power2.inOut') =>
        keep(gsap.fromTo(s, { trainX: from }, { trainX: to, ease, immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, ...trigger } }));

      // Arrival: the train glides in between the two cities and opens its doors.
      const intro = gsap.timeline({ onUpdate: dirty });
      intro
        .fromTo(s, { ...shots.hero, trainX: ARRIVAL_X, doors: 0, az: shots.hero.az + 14, dist: shots.hero.dist * 1.35 }, { ...shots.hero, trainX: 0, duration: 4, ease: 'power3.out' })
        .to(s, { doors: 1, duration: 1.3, ease: 'power2.inOut' }, '-=0.3');
      // Opened mid-page (a #section link): skip straight to the parked frame.
      if (window.scrollY > 10) intro.progress(1);

      // Into the intro: the doors close and the camera swings round to the side.
      keep(gsap.fromTo(s, { doors: 1 }, { doors: 0, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#intro', start: 'top 95%', end: 'top 60%', onEnter: () => intro.progress(1) } }));
      tween(shots.hero, shots.panorama, { trigger: '#intro', start: 'top bottom', end: 'top top' });
      move(0, 5, { trigger: '#intro', start: 'top 60%', end: 'bottom top' }, 'power1.in');

      // Every round is a stop.
      let prev = shots.panorama;
      let prevX = 5;
      document.querySelectorAll('[data-ride-stop]').forEach((stop, i) => {
        const at = shots.round[i % shots.round.length];
        const x = FIRST_STOP_X + i * STOP_SPACING;
        const arrive = pinned ? 'top top' : 'top 25%';
        tween(prev, at, { trigger: stop, start: 'top bottom', end: arrive });
        move(prevX, x, { trigger: stop, start: 'top bottom', end: arrive });
        prev = at;
        prevX = x;
        if (pinned) {
          // While the round is pinned: the train edges forward and the camera drifts.
          const pin = Number(stop.dataset.pin) || 180;
          const drift = { ...at, az: at.az + (i % 2 ? -7 : 7) };
          tween(at, drift, { trigger: stop, start: 'top top', end: `+=${pin}%` }, 'none');
          move(x, x + CREEP, { trigger: stop, start: 'top top', end: `+=${pin}%` }, 'none');
          prev = drift;
          prevX = x + CREEP;
        }
      });

      // The next sections have fields of their own: the train fades out behind
      // them, comes back for the timetables, and leaves again.
      const plateX = prevX + STOP_SPACING;
      tween({ ...prev, opacity: 1 }, { ...prev, opacity: 0 }, { trigger: '#flips', start: 'top 85%', end: 'top 35%' });
      tween({ ...shots.plate, trainX: plateX, opacity: 0 }, { ...shots.plate, trainX: plateX, opacity: 1 }, { trigger: '#timetables', start: 'top 90%', end: 'top 30%' }, 'power2.out');
      tween({ opacity: 1 }, { opacity: 0 }, { trigger: '#deadlines', start: 'top 90%', end: 'top 45%' }, 'none');

      // A jump (a link, a reload mid-page) can skip past many moves in one frame, and
      // their smoothing then finishes in no particular order. Finish it now and
      // replay every move in page order, so the latest one decides the frame.
      const parked = { ...shots.hero, trainX: 0, doors: 1 };
      const settle = () => {
        intro.progress(1);
        Object.assign(s, parked);
        for (const t of moves) {
          const st = t.scrollTrigger;
          st.getTween?.()?.progress(1);
          if (st.progress <= 0) continue;
          // Nudge then set, so the move writes its values even if its progress has not changed.
          t.progress(st.progress > 0.5 ? st.progress - 0.001 : st.progress + 0.001, true).progress(st.progress, true);
        }
        dirty();
      };
      let lastY = window.scrollY;
      let late = null;
      const onScroll = () => {
        const y = window.scrollY;
        if (Math.abs(y - lastY) > window.innerHeight) {
          requestAnimationFrame(settle);
          late?.kill();
          late = gsap.delayedCall(scrub.scrub + 0.2, settle);
        }
        lastY = y;
      };
      window.addEventListener('scroll', onScroll, { passive: true });

      // Pointer parallax on the opening frame only; fine pointers only.
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const toX = gsap.quickTo(s, 'px', { duration: 1.4, ease: 'power3.out', onUpdate: dirty });
        const toY = gsap.quickTo(s, 'py', { duration: 1.4, ease: 'power3.out', onUpdate: dirty });
        const onMove = (e) => {
          if (window.scrollY > window.innerHeight * 0.5) return;
          toX((e.clientX / window.innerWidth - 0.5) * -5);
          toY((e.clientY / window.innerHeight - 0.5) * 2.5);
        };
        const reset = () => {
          toX(0);
          toY(0);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('blur', reset);
        document.documentElement.addEventListener('pointerleave', reset);
        return () => {
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('blur', reset);
          document.documentElement.removeEventListener('pointerleave', reset);
        };
      }
      return () => window.removeEventListener('scroll', onScroll);
    },
  );

  // Pins are created by the sections before this runs: sort, then re-measure.
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  return () => {
    mm.revert();
    gsap.ticker.remove(tick);
  };
}
