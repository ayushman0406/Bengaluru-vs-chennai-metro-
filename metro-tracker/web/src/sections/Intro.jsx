import { SCORELINE, LATEST } from '../data/race.js';
import useEntrance from '../lib/useEntrance.js';

/* A heading that captions the train: it runs full width below, off the foot of the screen. */
export default function Intro() {
  const ref = useEntrance();
  return (
    <section ref={ref} id="intro" aria-labelledby="intro-title" className="page-x relative h-[100svh] min-h-[560px] pt-[calc(var(--bar)+9svh)]">
      <div className="grid grid-cols-12 gap-x-6 gap-y-7">
        <h2 id="intro-title" data-enter className="t-head col-span-12 max-w-[13ch] lg:col-span-7">
          The race is closer than {SCORELINE}
        </h2>
        <div className="col-span-12 flex flex-col gap-4 sm:flex-row sm:gap-12 lg:col-span-4 lg:col-start-9 lg:flex-col lg:gap-5 lg:self-end">
          <p data-enter className="t-body max-w-[30ch] text-ink">
            {LATEST.MAA}
          </p>
          <p data-enter className="t-body max-w-[30ch] text-ink">
            {LATEST.BLR}
          </p>
        </div>
      </div>
    </section>
  );
}
