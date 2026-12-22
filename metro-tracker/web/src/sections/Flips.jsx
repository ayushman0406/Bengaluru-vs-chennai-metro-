import { FLIPS } from '../data/race.js';
import { PHOTOS } from '../data/photos.js';
import useEntrance from '../lib/useEntrance.js';

/* Numbers stated without raising the voice: each margin, and what would move it. */
export default function Flips() {
  const ref = useEntrance();
  return (
    <section ref={ref} id="flips" aria-labelledby="flips-title" className="page-x relative bg-surface py-[18svh]">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 lg:col-span-7 lg:col-start-2">
          <h2 id="flips-title" data-enter className="t-lead pl-[calc(88px+1.25rem)] sm:pl-[calc(132px+1.5rem)]">
            Rounds that can still flip
          </h2>
          <dl className="mt-14 space-y-7">
            {FLIPS.map((f) => (
              <div key={f.figure} data-enter className="grid grid-cols-[88px_1fr] items-baseline gap-x-5 sm:grid-cols-[132px_1fr] sm:gap-x-6">
                <dt className="t-lead figures text-right font-medium text-ink">{f.figure}</dt>
                <dd className="t-body max-w-[44ch] text-ink">{f.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure data-enter className="col-span-8 col-start-5 mt-14 sm:col-span-6 sm:col-start-7 lg:col-span-3 lg:col-start-9 lg:mt-20">
          <img src={PHOTOS.blueLine.src} width={PHOTOS.blueLine.width} height={PHOTOS.blueLine.height} decoding="async" alt={PHOTOS.blueLine.alt} className="aspect-square w-full object-cover" />
          <figcaption className="t-small mt-3 text-muted">{PHOTOS.blueLine.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
