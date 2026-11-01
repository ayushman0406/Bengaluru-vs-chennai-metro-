import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* The ride, in story beats. Camera framings are in scene units; trainX is the
   nose position (0 = stopped at Civic Square, 170 = stopped at the Terminus). */
const SHOTS = {
  desktop: {
    hero: { az: 22, el: 5, dist: 16.5, tx: -3.6, ty: 2.6, opacity: 1 },
    depart: { az: 48, el: 8, dist: 18, tx: -6, ty: 2.2, opacity: 1 },
    scale: { az: 86, el: 3, dist: 26, tx: -10.6, ty: 0.9, opacity: 1 },
    cost: { az: 5, el: 2.5, dist: 9, tx: -0.3, ty: 0.9, opacity: 1 },
    delays: { az: 150, el: 16, dist: 18, tx: -14, ty: 0.6, opacity: 1 },
    aerial: { az: 100, el: 58, dist: 40, tx: -10, ty: 0, opacity: 0.2 },
    terminus: { az: 30, el: 5, dist: 15, tx: -4, ty: 2.0, opacity: 1 },
  },
  mobile: {
    hero: { az: 28, el: 7, dist: 26, tx: -5, ty: 0.9, opacity: 1 },
    depart: { az: 60, el: 9, dist: 28, tx: -8, ty: -0.2, opacity: 0.6 },
    scale: { az: 80, el: 6, dist: 30, tx: -10.6, ty: 0.3, opacity: 0.35 },
    aerial: { az: 100, el: 62, dist: 46, tx: -10, ty: 0, opacity: 0.16 },
    terminus: { az: 30, el: 8, dist: 24, tx: -5, ty: 1.4, opacity: 1 },
  },
};

const ARRIVAL_X = -62;
const TERMINUS_X = 170;

export function choreograph(scene, { reduced }) {
  const s = scene.state;
  const dirty = () => scene.markDirty();
  const tick = () => scene.render();
  gsap.ticker.add(tick);

  const mm = gsap.matchMedia();

  mm.add(
    { desktop: '(min-width: 1024px)', mobile: '(max-width: 1023px)', reduced: '(prefers-reduced-motion: reduce)' },
    (ctx) => {
      const shots = ctx.conditions.desktop ? SHOTS.desktop : SHOTS.mobile;

      if (ctx.conditions.reduced) {
        // One still frame at the station, doors open, dimmed behind the data.
        Object.assign(s, shots.hero, { trainX: 0, doors: 1 });
        dirty();
        ScrollTrigger.create({
          trigger: '#central-journey',
          start: 'top 60%',
          endTrigger: '#terminus',
          end: 'top 60%',
          onToggle: (self) => {
            s.opacity = self.isActive ? 0.2 : 1;
            dirty();
          },
        });
        return undefined;
      }

      const scrub = { scrub: 0.8, invalidateOnRefresh: true };
      const tween = (from, to, trigger, ease = 'none') =>
        gsap.fromTo(s, { ...from }, { ...to, ease, immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, ...trigger } });

      // 1. Arrival: the train glides into Civic Square, stops, and opens its doors.
      const intro = gsap.timeline({ onUpdate: dirty });
      intro
        .fromTo(s, { ...shots.hero, trainX: ARRIVAL_X, doors: 0, az: shots.hero.az + 16, dist: shots.hero.dist + 5 }, { ...shots.hero, trainX: 0, duration: 3.2, ease: 'power3.out' })
        .to(s, { doors: 1, duration: 0.9, ease: 'power2.inOut' }, '-=0.15');
      // Opened mid-page (a #section link): skip straight to the parked frame.
      if (window.scrollY > 10) intro.progress(1);

      // 2. Departure: on the first scroll the doors close and the train pulls away.
      if (ctx.conditions.desktop) {
        const depart = gsap.timeline({
          defaults: { ease: 'none' },
          onUpdate: dirty,
          scrollTrigger: { trigger: '#scorecard', start: 'top top', end: '+=70%', pin: true, ...scrub, onEnter: () => intro.progress(1) },
        });
        depart
          .fromTo(s, { doors: 1 }, { doors: 0, duration: 0.3, immediateRender: false })
          .fromTo(s, { trainX: 0 }, { trainX: 6, duration: 0.7, ease: 'power2.in', immediateRender: false }, 0.3)
          .fromTo(s, { ...shots.hero }, { ...shots.depart, duration: 1, immediateRender: false }, 0)
          .to('[data-hero-card]', { opacity: 0.15, y: 24, duration: 0.6 }, 0.4);

        tween(shots.depart, shots.scale, { trigger: '#battle-track', start: 'top bottom', end: 'top top' });
        gsap.fromTo(s, { trainX: 6 }, { trainX: 10, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#battle-track', start: 'top bottom', end: 'top top' } });

        // 3. The three battles: side, head-on, rear quarter, each landing as the cards switch.
        const sentinels = document.querySelectorAll('#battle-track [data-index]');
        if (sentinels[1]) tween(shots.scale, shots.cost, { trigger: sentinels[1], start: 'top 85%', end: 'top 15%' });
        if (sentinels[2]) tween(shots.cost, shots.delays, { trigger: sentinels[2], start: 'top 85%', end: 'top 15%' });
        // Rolls through scale and cost, then eases off into the delays beat.
        gsap.fromTo(s, { trainX: 10 }, { trainX: 26, ease: 'power2.out', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#battle-track', start: 'top top', end: 'bottom bottom' } });

        tween(shots.delays, shots.aerial, { trigger: '#cost', start: 'top bottom', end: 'top 30%' });
      } else {
        const depart = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: dirty, scrollTrigger: { trigger: '#scorecard', start: 'top top', end: 'bottom top', ...scrub, onEnter: () => intro.progress(1) } });
        depart
          .fromTo(s, { doors: 1 }, { doors: 0, duration: 0.25, immediateRender: false })
          .fromTo(s, { trainX: 0 }, { trainX: 10, duration: 0.75, ease: 'power2.in', immediateRender: false }, 0.25)
          .fromTo(s, { ...shots.hero }, { ...shots.depart, duration: 1, immediateRender: false }, 0);
        tween(shots.depart, shots.scale, { trigger: '#central-journey', start: 'top 60%', end: 'bottom bottom' });
        gsap.fromTo(s, { trainX: 10 }, { trainX: 26, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#central-journey', start: 'top 60%', end: 'bottom bottom' } });
        tween(shots.scale, shots.aerial, { trigger: '#cost', start: 'top bottom', end: 'top 30%' });
      }

      // 4. The long run past the data, then 5. arrival at the Terminus, doors open.
      gsap.fromTo(s, { trainX: 26 }, { trainX: TERMINUS_X - 22, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#cost', start: 'top bottom', endTrigger: '#terminus', end: 'top bottom' } });
      tween(shots.aerial, shots.terminus, { trigger: '#terminus', start: 'top bottom', end: 'top top' });
      gsap.fromTo(s, { trainX: TERMINUS_X - 22 }, { trainX: TERMINUS_X, ease: 'power3.out', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#terminus', start: 'top bottom', end: 'top 15%' } });
      gsap.fromTo(s, { doors: 0 }, { doors: 1, ease: 'power2.inOut', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#terminus', start: 'top 15%', end: 'top -10%' } });

      // Pointer parallax on the opening frame only; additive and fine pointers only.
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const toX = gsap.quickTo(s, 'px', { duration: 0.9, ease: 'power3.out', onUpdate: dirty });
        const toY = gsap.quickTo(s, 'py', { duration: 0.9, ease: 'power3.out', onUpdate: dirty });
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

  // The hero pin adds height above everything else; re-measure every trigger.
  ScrollTrigger.refresh();

  return () => {
    mm.revert();
    gsap.ticker.remove(tick);
  };
}
