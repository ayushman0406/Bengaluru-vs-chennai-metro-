import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* Camera framings, one per story beat. trainX is driven separately so the
   train keeps travelling (and the viaduct streams past) between beats. */
const SHOTS = {
  desktop: {
    hero: { az: 26, el: 5, dist: 21, tx: -2.8, ty: 3.9, opacity: 1 },
    scale: { az: 84, el: 4, dist: 30, tx: -10.7, ty: 1.3, opacity: 1 },
    cost: { az: 6, el: 3, dist: 13, tx: -0.5, ty: 1.4, opacity: 1 },
    delays: { az: 148, el: 18, dist: 22, tx: -14, ty: 1.2, opacity: 1 },
    aerial: { az: 100, el: 62, dist: 48, tx: -10, ty: 0, opacity: 0.2 },
  },
  mobile: {
    hero: { az: 30, el: 8, dist: 30, tx: -5, ty: -1.1, opacity: 1 },
    scale: { az: 80, el: 6, dist: 34, tx: -10.7, ty: 0.5, opacity: 0.35 },
    aerial: { az: 100, el: 62, dist: 52, tx: -10, ty: 0, opacity: 0.16 },
  },
};

const ARRIVAL_X = -52;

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
        // A single still frame, dimmed behind the data sections. No travel, no orbit.
        Object.assign(s, shots.hero, { trainX: 0 });
        dirty();
        ScrollTrigger.create({
          trigger: '#central-journey',
          start: 'top 60%',
          onToggle: (self) => {
            s.opacity = self.isActive || self.progress > 0 ? 0.2 : 1;
            dirty();
          },
          endTrigger: '#main',
          end: 'bottom bottom',
        });
        return;
      }

      const scrub = { scrub: 0.8, invalidateOnRefresh: true };
      const step = (from, to, trigger) =>
        gsap.fromTo(s, { ...from }, { ...to, ease: 'none', immediateRender: false, overwrite: 'auto', onUpdate: dirty, scrollTrigger: { ...scrub, ...trigger } });

      // Arrival: the train pulls in and stops while the hero composes around it.
      gsap.fromTo(
        s,
        { ...shots.hero, trainX: ARRIVAL_X, az: shots.hero.az + 14, dist: shots.hero.dist + 3 },
        { ...shots.hero, trainX: 0, duration: 2.6, ease: 'power3.out', onUpdate: dirty },
      );

      if (ctx.conditions.desktop) {
        const track = document.getElementById('battle-track');
        const sentinels = track ? track.querySelectorAll('[data-index]') : [];
        step(shots.hero, shots.scale, { trigger: '#battle-track', start: 'top bottom', end: 'top top' });
        if (sentinels[1]) step(shots.scale, shots.cost, { trigger: sentinels[1], start: 'top 85%', end: 'top 15%' });
        if (sentinels[2]) step(shots.cost, shots.delays, { trigger: sentinels[2], start: 'top 85%', end: 'top 15%' });
        step(shots.delays, shots.aerial, { trigger: '#cost', start: 'top bottom', end: 'top 30%' });

        gsap.fromTo(s, { trainX: 0 }, { trainX: 8, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#battle-track', start: 'top bottom', end: 'top top' } });
        // Rolls forward through scale and cost, then decelerates into the delays beat.
        gsap.fromTo(s, { trainX: 8 }, { trainX: 24, ease: 'power2.out', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#battle-track', start: 'top top', end: 'bottom bottom' } });
        gsap.fromTo(s, { trainX: 24 }, { trainX: 170, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#cost', start: 'top bottom', endTrigger: '#main', end: 'bottom bottom' } });
      } else {
        step(shots.hero, shots.scale, { trigger: '#central-journey', start: 'top 90%', end: 'top 20%' });
        step(shots.scale, shots.aerial, { trigger: '#cost', start: 'top bottom', end: 'top 30%' });
        gsap.fromTo(s, { trainX: 0 }, { trainX: 150, ease: 'none', immediateRender: false, onUpdate: dirty, scrollTrigger: { ...scrub, trigger: '#central-journey', start: 'top bottom', endTrigger: '#main', end: 'bottom bottom' } });
      }

      // Pointer parallax on the opening frame only; additive and fine pointers only.
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const toX = gsap.quickTo(s, 'px', { duration: 0.9, ease: 'power3.out', onUpdate: dirty });
        const toY = gsap.quickTo(s, 'py', { duration: 0.9, ease: 'power3.out', onUpdate: dirty });
        const onMove = (e) => {
          if (window.scrollY > window.innerHeight * 0.8) return;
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

  return () => {
    mm.revert();
    gsap.ticker.remove(tick);
  };
}
