import { useEffect, useRef } from 'react';

const SRC = {
  profile: '/assets/indian_metro_automotive',
  headon: '/assets/indian_metro_headon',
};

function TrainImage({ base, className, priority = false }) {
  return (
    <picture>
      <source type="image/webp" srcSet={`${base}-960.webp 960w, ${base}.webp 1376w`} sizes="(max-width: 1023px) 100vw, 72rem" />
      <img
        src={`${base}.jpg`}
        alt=""
        width="1376"
        height="768"
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        loading={priority ? 'eager' : 'lazy'}
        className={`train-img block h-auto w-full ${className}`}
      />
    </picture>
  );
}

/* Fixed, illustrative centrepiece. All motion is CSS driven by --scroll
   (see useScrollVar and .train-stage in index.css), so it never re-renders.
   The only JS is a boundary check that lets it recede behind the data sections. */
export default function GlobalMetroCanvas() {
  const stageRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const featured = ['scorecard', 'central-journey'].map((id) => document.getElementById(id)).filter(Boolean);
    if (!stage || !featured.length) return undefined;
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
      stage.toggleAttribute('data-receded', visible.size === 0);
    });
    featured.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={stageRef} className="train-stage pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="platform-light absolute inset-0" />

      <div className="train-presence train-band absolute inset-0 flex items-center justify-center [perspective:1200px]">
        <div className="train-arrive w-full max-w-6xl px-4 sm:px-8">
          <div className="train train-feather relative">
            <TrainImage base={SRC.profile} priority />
            <TrainImage base={SRC.headon} className="train-img-headon absolute inset-0" />
          </div>
        </div>
      </div>

      <div className="train-scrim absolute inset-0 hidden lg:block" />
    </div>
  );
}
