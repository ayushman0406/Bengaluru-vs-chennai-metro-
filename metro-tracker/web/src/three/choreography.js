import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PINNED, WIDE } from '../lib/motion.js';
import { laidOut } from '../lib/place.js';
import { LEAD_EVENT, live } from './live.js';
import { PLACES } from './buildLine.js';
import { TRAIN_LENGTH as L } from './buildTrain.js';
import { frame } from './frame.js';
import { EASE, follow, track } from './tracks.js';

gsap.registerPlugin(ScrollTrigger);

/* The race, driven by the scroll. Bengaluru's train runs on the left track and
   Chennai's on the right. In each round they come in level; as the two numbers
   land, the leader pulls ahead by the round's own margin (data-lead, in train
   lengths, from data/race.js), and they draw level again on the way to the next.

   Each round happens at a place along the line that is about its question. A
   shot says what to look at and from which side; frame.js solves how far back
   the camera stands so it fills the gap the page leaves for it, and the whole
   scene is read from tracks.js by scroll position alone.

   Where the page is not pinned (reduced motion, or a screen too short to hold a
   round), the race is told in pictures instead: each section has its own still,
   which scrolls with its words. */

// Where level noses stand at each stop, in metres along the line.
const STOPS = {
  hero: 0,
  intro: 40,
  rounds: [184, PLACES.station[1] - 3, 474, PLACES.gap[0] - 7, PLACES.tunnel[1] + 12, 1002, PLACES.gantry + 9, 1290],
  plate: 1430,
};
const ARRIVAL = { from: -270, seconds: 4.4 };

/* A box round the front of both trains: `back` metres of the one behind, and
   everything up to the nose of the one ahead. */
const pair = (lead, back, { y = [0, 4.4], z = [-4.7, 4.7], ahead = 0 } = {}) => {
  const half = (Math.abs(lead) * L) / 2;
  return { x: [-half - back, half + ahead], y, z };
};

/* The rest of both trains, and the line behind them: free to run off the sides, never up into the words. */
const tails = (lead, { y = 4.6 } = {}) => {
  const half = (Math.abs(lead) * L) / 2;
  return { x: [-half - L - 30, -half], y: [0, y], z: [-4.7, 4.7] };
};

/* From a negative az the trains run off to the upper right, clear of the
   question at the top left; from a positive one they are kept low. `gap` picks
   the space to fill: 'low' runs under the whole question, 'right' starts beside
   its sentence. `clear` is how far past the leading nose the line stays solid,
   and where it has dissolved into the page, before it can reach a number. */
const SHOTS = {
  wide: {
    hero: (l) => ({ az: 9, el: 2.6, fov: 30, subject: pair(l, 1), fit: 'height', align: 0.5, clear: [-1, 7.5] }),
    intro: (l) => ({ az: 47, el: 8, subject: pair(l, 34), fit: 'both', align: 0.5, clear: [16, 60] }),
    rounds: [
      () => ({ az: 58, el: 11, fov: 24, subject: pair(0, 56, { y: [-2.5, 4.4] }), behind: tails(0), gap: 'low', clear: [10, 44], drift: { az: -9 } }),
      () => ({ az: -21, el: 11, fov: 22, subject: pair(0, 16, { y: [-0.4, 4.4] }), behind: tails(0, { y: 5.2 }), gap: 'right', align: 0.4, clear: [0.5, 10], drift: { az: -7, el: 1 } }),
      (l) => ({ az: -50, el: 6, fov: 22, subject: pair(l, 14, { y: [-1.6, 4.4] }), gap: 'right', align: 0.46, clear: [6, 30], drift: { az: 7 } }),
      () => ({ az: -62, el: 8, fov: 22, subject: { x: [-18, PLACES.gap[1] - PLACES.gap[0] + 10], y: [-3, 7], z: [-4.7, 4.7] }, gap: 'low', clear: [80, 130], drift: { az: 6 } }),
      (l) => ({ az: 3, el: 4, fov: 26, subject: pair(l, 0, { y: [-0.4, 5.3], z: [-6.7, 6.7] }), gap: 'low', clear: [0, 9], drift: { az: -6 } }),
      (l) => ({ az: 50, el: 5, fov: 22, subject: pair(l, 13, { y: [-1.6, 4.4] }), behind: tails(l), gap: 'low', clear: [6, 30], drift: { az: -7 } }),
      (l) => ({ az: -6, el: 4.6, fov: 26, subject: pair(l, -10, { y: [-0.4, 6.7] }), gap: 'right', align: 0.3, clear: [-1, 7], drift: { az: 5 } }),
      (l) => ({ az: 82, el: 20, fov: 24, subject: pair(l, 28, { y: [-1, 4.4] }), gap: 'low', clear: [12, 46], drift: { az: 5, el: -4 } }),
    ],
    plate: (l) => ({ az: 4, el: 15, fov: 15, subject: pair(l, 9), fit: 'both', align: 0.5, clear: [5, 26] }),
  },
  tall: {
    hero: (l) => ({ az: 8, el: 4, subject: pair(l, 0), fit: 'both', align: 0.5, clear: [-1, 7.5] }),
    intro: (l) => ({ az: 36, el: 10, subject: pair(l, 18), fit: 'both', align: 0.5, clear: [12, 46] }),
    rounds: [
      () => ({ az: 30, el: 11, subject: pair(0, 24), behind: tails(0), gap: 'low', clear: [8, 34], drift: { az: -8 } }),
      () => ({ az: -12, el: 11, fov: 22, subject: pair(0, 14), behind: tails(0, { y: 5.2 }), gap: 'low', clear: [3, 18], drift: { az: 7 } }),
      (l) => ({ az: -15, el: 7, fov: 24, subject: pair(l, 0), behind: tails(l), gap: 'low', clear: [4, 24], drift: { az: 7 } }),
      () => ({ az: 33, el: 16, subject: { x: [-6, 46], y: [-2, 6], z: [-4.7, 4.7] }, behind: tails(0), gap: 'low', clear: [80, 130], drift: { az: -6 } }),
      (l) => ({ az: 2, el: 5, fov: 26, subject: pair(l, 0, { y: [0, 5.3], z: [-6.7, 6.7] }), gap: 'low', clear: [4, 24], drift: { az: -4 } }),
      (l) => ({ az: 17, el: 7, fov: 24, subject: pair(l, 0), behind: tails(l), gap: 'low', clear: [6, 30], drift: { az: -7 } }),
      (l) => ({ az: -7, el: 6, fov: 26, subject: pair(l, -4, { y: [0, 6.7] }), behind: tails(l), gap: 'low', clear: [4, 22], drift: { az: 4 } }),
      (l) => ({ az: 30, el: 19, fov: 24, subject: pair(l, 4), behind: tails(l), gap: 'low', clear: [8, 34], drift: { az: -6 } }),
    ],
    plate: (l) => ({ az: 9, el: 14, fov: 22, subject: pair(l, 4), fit: 'both', align: 0.5, clear: [5, 28] }),
  },
  // Above the timetables on a phone held sideways the space is a strip: seen from the side, the gap runs
  // along it. From Chennai's side, so that both noses show while Bengaluru leads.
  strip: (l) => ({ az: -72, el: 20, fov: 22, subject: pair(l, 12, { y: [-0.6, 4.4] }), fit: 'both', align: 0.5, clear: [14, 50] }),
};

const CREEP = 2.4; // metres the pair edges forward while a round is on screen

/** Runs the race in `scene` until the returned function is called. */
export function choreograph(scene) {
  let stop = perform(scene);
  let again = null;
  // Turning a phone, or switching motion off, moves the page between pinned and not. The
  // sections put their own pins in order first.
  const pinned = window.matchMedia(PINNED);
  const change = () => {
    stop();
    stop = () => {};
    again?.kill();
    again = gsap.delayedCall(0.2, () => (stop = perform(scene)));
  };
  pinned.addEventListener('change', change);
  return () => {
    pinned.removeEventListener('change', change);
    again?.kill();
    stop();
  };
}

function perform(scene) {
  const s = scene.state;
  const wide = window.matchMedia(WIDE);
  const pinned = window.matchMedia(PINNED);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const stops = [...document.querySelectorAll('[data-ride-stop]')];
  const leadIn = (el) => Number(el?.dataset.lead) || 0;
  const plate = { lead: live.lead ?? leadIn($('#timetables')) };

  // Triggers here only measure: ScrollTrigger knows where a pinned page really puts things.
  const at = (trigger, start, end = start) => ScrollTrigger.create({ trigger, start, end });
  const marks = {
    intro: at('#intro', 'top bottom', 'top top'),
    rounds: stops.map((stop) => at(stop, 'top top', pinned.matches ? `+=${Number(stop.dataset.pin) || 140}%` : 'top top')),
    flips: at('#flips', 'top 85%', 'top 35%'),
    plate: at('#timetables', 'top 90%', 'top top'),
    leave: at('#deadlines', 'top 90%', 'top 45%'),
  };

  let read = null;
  let pictures = [];

  /* The free space each stop leaves for the picture, in pixels of the screen it is seen on. */
  function gaps() {
    const { w, h } = scene.view;
    const margin = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--margin')) || 24;
    const bar = 56;
    const rect = (el) => el.getBoundingClientRect();
    const [first, second] = document.querySelectorAll('#race-title > span:not(.sr-only)');
    const hero = { left: 0, right: w, top: laidOut(first).bottom, bottom: laidOut(second).top };
    const intro = $('#intro');
    const introFoot = Math.max(...[...intro.querySelectorAll('[data-enter]')].map((el) => el.offsetTop + el.offsetHeight));
    const stage = rect($('#timetables .stage-gap'));

    return {
      // Beside the V and the S on a wide screen, below them on a tall one (components/Versus.jsx).
      hero: wide.matches
        ? { ...hero, top: hero.top + (hero.bottom - hero.top) * 0.06, bottom: hero.bottom + (hero.bottom - hero.top) * 0.02 }
        : { left: margin, right: w - margin, top: hero.top + (hero.bottom - hero.top) * 0.4, bottom: hero.bottom - (hero.bottom - hero.top) * 0.04 },
      intro: { left: margin, right: w - margin, top: pinned.matches ? Math.min(h * 0.62, introFoot + h * 0.06) : introFoot + h * 0.06, bottom: Math.max(h, intro.offsetHeight) * 0.96 },
      plate: { left: margin, right: Math.min(w, stage.width) - margin, top: (pinned.matches ? bar : 0) + h * 0.04, bottom: Math.min(h, stage.height) - (wide.matches ? h * 0.08 : margin) },
      rounds: stops.map((stop) => {
        const top = rect(stop).top;
        const question = rect($('h3', stop));
        const sentence = rect($('[data-sentence]', stop));
        const foot = rect($('[data-band]', stop)).top - top - h * 0.035;
        const low = { left: margin, right: w - margin, top: sentence.bottom - top + h * 0.035, bottom: foot };
        const words = document.createRange();
        words.selectNodeContents($('[data-sentence]', stop));
        const right = { left: Math.min(w * 0.5, words.getBoundingClientRect().right + w * 0.02), right: w, top: question.bottom - top + h * 0.02, bottom: foot };
        return { low, right };
      }),
    };
  }

  /* Rebuilds every track from where things are now. Runs after each ScrollTrigger refresh. */
  function measure() {
    const shots = wide.matches ? SHOTS.wide : SHOTS.tall;
    const space = gaps();
    const plateShot = space.plate.right - space.plate.left > 2.4 * (space.plate.bottom - space.plate.top) ? SHOTS.strip : shots.plate;
    // Unpinned, the canvas is moved down its section until the picture's space is in the middle of it.
    const drop = (gap) => (pinned.matches ? 0 : Math.max(0, (gap.top + gap.bottom) / 2 - scene.view.h / 2));
    const solve = (shot, gap) => {
      const nose = shot.subject.x[1];
      const down = drop(gap);
      return { ...frame(shot, { ...gap, top: gap.top - down, bottom: gap.bottom - down }, scene.view), front: nose + shot.clear[0], reach: nose + shot.clear[1] };
    };
    const level = leadIn($('#top'));
    const { h } = scene.view;

    const hero = solve(shots.hero(level), space.hero);
    pictures = [];
    const intro = solve(shots.intro(level), space.intro);
    const camera = [[0, hero], [marks.intro.end, intro]];
    const x = [[0, STOPS.hero], [marks.intro.start + h * 0.2, STOPS.hero], [marks.intro.end, STOPS.intro, 'travel']];
    const lead = [[0, level], [marks.intro.end, level]];
    const doors = [[0, 0]];
    const built = [[0, 0]];
    const signals = { BLR: [[0, 0]], MAA: [[0, 0]] };

    stops.forEach((stop, i) => {
      const margin = leadIn(stop);
      const shot = shots.rounds[i % shots.rounds.length](margin);
      const { start: arrive, end } = marks.rounds[i];
      const when = (share) => arrive + (end - arrive) * share;
      const here = solve(shot, space.rounds[i][shot.gap]);
      const drift = { ...here, az: here.az + (shot.drift?.az ?? 0), el: here.el + (shot.drift?.el ?? 0), dist: here.dist * 0.97 };

      camera.push([arrive, here], [when(1), drift, 'linear']);
      // The one behind holds its place while the leader pulls away from it.
      const pull = (Math.abs(margin) * L) / 2;
      x.push([arrive, STOPS.rounds[i], 'travel'], [when(0.05), STOPS.rounds[i] + 0.1], [when(0.46), STOPS.rounds[i] + pull + CREEP * 0.6, 'inOut'], [when(1), STOPS.rounds[i] + pull + CREEP, 'linear']);
      lead.push([arrive - h * 0.35, 0], [when(0.05), 0], [when(0.46), margin, 'inOut'], [when(1), margin]);

      const place = stop.dataset.round;
      const waits = place === 'avgDelay';
      pictures.push({
        el: stop,
        gap: space.rounds[i][shot.gap],
        // From level to the round's result, as the picture comes up the screen.
        at: (t) => ({ ...here, x: STOPS.rounds[i] + pull * t, lead: margin * t, doors: place === 'stations' ? 1 : 0, built: place === 'delivered' ? 0.35 : 0, goBLR: Number(waits && margin > 0), goMAA: Number(waits && margin < 0) }),
      });
      if (place === 'stations') doors.push([when(0.02), 0], [when(0.24), 1], [when(0.84), 1], [when(1), 0]);
      if (place === 'delivered') built.push([when(0.04), 0], [when(1), 0.62, 'linear'], [when(1) + h * 0.2, 1, 'linear']);
      if (waits) {
        const [ahead, behind] = margin > 0 ? ['BLR', 'MAA'] : ['MAA', 'BLR'];
        signals[ahead].push([when(0.06), 0], [when(0.061), 1, 'hold']);
        signals[behind].push([when(0.9), 0], [when(0.901), 1, 'hold']);
      }
    });

    const parked = { doors: 0, built: 0, goBLR: 0, goMAA: 0 };
    pictures.unshift({ el: $('#top'), gap: space.hero, at: () => ({ ...parked, ...hero, x: STOPS.hero, lead: level }) }, { el: $('#intro'), gap: space.intro, at: () => ({ ...parked, ...intro, x: STOPS.intro, lead: level }) });
    pictures.push({ el: $('#timetables'), gap: space.plate, at: () => ({ ...parked, ...solve(plateShot(plate.lead), space.plate), x: STOPS.plate, lead: plate.lead }) });

    // The next sections have fields of their own: the trains fade out behind
    // them, and come back beside the timetables with the gap the chosen date gives.
    const hidden = marks.flips.end + 1;
    camera.push([hidden, () => solve(plateShot(plate.lead), space.plate), 'hold']);
    x.push([hidden, STOPS.plate, 'hold']);
    lead.push([hidden, () => plate.lead, 'hold']);
    const opacity = [[0, 1], [marks.flips.start, 1], [marks.flips.end, 0], [marks.plate.start, 0], [marks.plate.start + (marks.plate.end - marks.plate.start) * 0.66, 1, 'out'], [marks.leave.start, 1], [marks.leave.end, 0, 'linear']];

    const tracks = {
      camera: track(camera), x: track(x), lead: track(lead), doors: track(doors), built: track(built), goBLR: track(signals.BLR), goMAA: track(signals.MAA), opacity: track(opacity),
    };
    read = (y) => ({
      ...tracks.camera(y), x: tracks.x(y), lead: tracks.lead(y), doors: tracks.doors(y), built: tracks.built(y), goBLR: tracks.goBLR(y), goMAA: tracks.goMAA(y), opacity: tracks.opacity(y),
    });
  }

  const cleanups = [];
  const listen = (target, type, fn, options) => {
    target.addEventListener(type, fn, options);
    cleanups.push(() => target.removeEventListener(type, fn, options));
  };
  const refreshed = () => {
    measure();
    if (pinned.matches) apply(true);
  };

  /* ---------- Reading the page ---------- */

  let y = window.scrollY;
  const arrival = { t: 0 };
  let last = '';
  function apply(force = false) {
    if (!read) return;
    const now = read(y);
    if (arrival.t < 1) {
      // Both trains race in, trading the lead, and settle where the score puts them.
      // Scrolling on before they have stopped takes over from the arrival.
      const left = (1 - arrival.t) ** 2.6 * Math.max(0, 1 - y / (scene.view.h * 0.5));
      now.x += ARRIVAL.from * left;
      now.lead += Math.sin(arrival.t * 9.4) * 0.42 * left ** 0.7;
      now.az += 16 * left;
      now.el += 5 * left;
      now.dist *= 1 + 0.5 * left;
      now.reach -= Math.min(0, now.x) * 0.5;
    }
    const key = JSON.stringify(now);
    if (key === last && !force) return;
    last = key;
    Object.assign(s, now);
    scene.markDirty();
  }

  ScrollTrigger.addEventListener('refresh', refreshed);
  cleanups.push(() => ScrollTrigger.removeEventListener('refresh', refreshed));
  // Pins are created by the sections before this runs: sort, then re-measure.
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  if (!read) refreshed();

  /* Unpinned: the canvas stands in whichever section is nearest the middle of the
     screen, showing that section's picture, and fades as the section leaves. */
  let shown = '';
  function picture() {
    const { h } = scene.view;
    let best = null;
    for (const p of pictures) {
      const top = p.el.getBoundingClientRect().top;
      const middle = top + (p.gap.top + p.gap.bottom) / 2;
      const away = Math.abs(middle - h / 2) / h;
      if (!best || away < best.away) best = { ...p, top, middle, away, down: Math.max(0, (p.gap.top + p.gap.bottom) / 2 - h / 2) };
    }
    const nearEnough = 1 - Math.min(1, Math.max(0, (best.away - 0.32) / 0.16));
    const t = reduced ? 1 : Math.min(1, Math.max(0, (h * 0.95 - best.middle) / (h * 0.5)));
    const now = { ...best.at(EASE.inOut(t)), opacity: nearEnough };
    const key = JSON.stringify(now);
    if (key !== shown) {
      shown = key;
      Object.assign(s, now);
      scene.markDirty();
    }
    // In whole pixels of the page: it stays put under a scrolling finger, and moves only from section to section.
    scene.canvas.style.transform = `translateY(${Math.round(best.top + window.scrollY + best.down)}px)`;
    scene.render();
  }

  let tick;
  if (!pinned.matches) {
    arrival.t = 1;
    tick = picture;
    cleanups.push(() => (scene.canvas.style.transform = ''));
  } else {
    // Opened part-way down (a #section link): no arrival, straight to that part of the race.
    if (window.scrollY > 10) arrival.t = 1;
    else {
      // Preparing the first frame takes a moment. The arrival waits for it to be on
      // screen, so what is seen is the whole of it.
      let race = null;
      let wait = requestAnimationFrame(() => {
        wait = requestAnimationFrame(() => (race = gsap.to(arrival, { t: 1, duration: ARRIVAL.seconds, ease: 'none' })));
      });
      cleanups.push(() => {
        cancelAnimationFrame(wait);
        race?.kill();
      });
    }
    tick = (time, delta) => {
      const to = window.scrollY;
      // A jump lands at once; ordinary scrolling is followed with a little weight.
      y = Math.abs(to - y) > scene.view.h * 1.6 || Math.abs(to - y) < 0.15 ? to : follow(y, to, Math.min(delta, 60) / 1000, 0.16);
      apply();
      scene.render();
    };

    // Pointer parallax on the opening frame only; fine pointers only.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const dirty = () => scene.markDirty();
      const toX = gsap.quickTo(s, 'px', { duration: 1.4, ease: 'power3.out', onUpdate: dirty });
      const toY = gsap.quickTo(s, 'py', { duration: 1.4, ease: 'power3.out', onUpdate: dirty });
      const rest = () => {
        toX(0);
        toY(0);
      };
      listen(window, 'pointermove', (e) => {
        if (window.scrollY > window.innerHeight * 0.5) return;
        toX((e.clientX / window.innerWidth - 0.5) * -5);
        toY((e.clientY / window.innerHeight - 0.5) * 2);
      }, { passive: true });
      listen(window, 'blur', rest);
      listen(document.documentElement, 'pointerleave', rest);
      const settle = ScrollTrigger.create({ trigger: '#intro', start: 'top 50%', onEnter: rest });
      cleanups.push(() => settle.kill());
    }
  }
  // The timetable's chosen date moves the trains to the kilometres each city would have.
  listen(window, LEAD_EVENT, (e) => gsap.to(plate, { lead: e.detail, duration: reduced ? 0 : 1.4, ease: 'power3.inOut', overwrite: true }));
  gsap.ticker.add(tick);
  // For checks: bring the scene level with the page at once, without the glide.
  scene.settle = () => {
    y = window.scrollY;
    if (pinned.matches) apply(true);
    tick(0, 0);
  };

  return () => {
    gsap.ticker.remove(tick);
    gsap.killTweensOf([arrival, plate, s]);
    [marks.intro, ...marks.rounds, marks.flips, marks.plate, marks.leave].forEach((m) => m.kill());
    cleanups.forEach((fn) => fn());
  };
}
