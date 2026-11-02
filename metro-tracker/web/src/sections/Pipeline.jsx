import { useState } from 'react';
import { CITIES } from '../data/overview.js';
import { STAGES } from '../data/race.js';
import { PHOTOS } from '../data/photos.js';
import useEntrance from '../lib/useEntrance.js';

const TINTS = ['var(--tint-1)', 'var(--tint-2)', 'var(--tint-3)', 'var(--tint-4)'];
const INK = { BLR: 'var(--blr)', MAA: 'var(--maa)' };
const PICTURES = { building: PHOTOS.madhavaram, open: PHOTOS.jayadeva };

/* Four stages every kilometre passes, darkest to lightest. One is open at a
   time; the others stand as slivers with their name reading upward. */
export default function Pipeline() {
  const ref = useEntrance();
  const [open, setOpen] = useState('building');

  return (
    <section ref={ref} id="pipeline" aria-labelledby="pipeline-title" className="page-x relative bg-ground py-[18svh]">
      <div className="grid grid-cols-12 gap-x-6 gap-y-6">
        <h2 id="pipeline-title" data-enter className="t-head col-span-12 max-w-[14ch] lg:col-span-6">
          From promise to platform
        </h2>
        <p data-enter className="t-lead col-span-12 max-w-[36ch] font-normal lg:col-span-5 lg:col-start-7 lg:self-end">
          Every kilometre passes the same four stages. This is how much of each network sits at each one today.
        </p>
      </div>
      <div data-enter className="mt-16 flex flex-col lg:h-[520px] lg:flex-row">
        {STAGES.map((s, i) => {
          const isOpen = s.id === open;
          return (
            <div
              key={s.id}
              className="relative flex flex-col overflow-hidden transition-[flex-basis,flex-grow] duration-[450ms] ease-[var(--ease-out)] lg:min-w-[72px]"
              style={{ background: TINTS[i], flexGrow: isOpen ? 1 : 0, flexBasis: isOpen ? '58%' : '0%' }}
            >
              <h3 className="m-0">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`stage-${s.id}`}
                  onClick={() => setOpen(s.id)}
                  className={`flex w-full cursor-pointer items-center px-5 text-left font-black tracking-tight text-ink ${isOpen ? 't-lead min-h-[64px] pt-5 lg:pt-7' : 't-lead min-h-[64px] lg:absolute lg:inset-0 lg:items-end lg:justify-start lg:pb-6'}`}
                >
                  <span className={isOpen ? '' : 'lg:origin-bottom-left lg:translate-x-[1.6em] lg:-rotate-90 lg:whitespace-nowrap'}>{s.name}</span>
                </button>
              </h3>
              <div id={`stage-${s.id}`} hidden={!isOpen} className="relative flex flex-1 flex-col justify-end gap-8 px-5 pb-7 pt-4 lg:min-w-[30rem]">
                {PICTURES[s.id] && (
                  <figure className="flex flex-col lg:absolute lg:bottom-7 lg:right-5 lg:top-0 lg:w-[46%]">
                    <img src={PICTURES[s.id].src} alt={PICTURES[s.id].alt} width={PICTURES[s.id].width} height={PICTURES[s.id].height} decoding="async" className="aspect-[3/2] w-full object-cover lg:aspect-auto lg:min-h-0 lg:flex-1" />
                    <figcaption className="t-small mt-3 text-ink">{PICTURES[s.id].caption}</figcaption>
                  </figure>
                )}
                <p className="t-body max-w-[36ch] text-ink lg:max-w-[30ch]">{s.text}</p>
                <dl className="grid max-w-[30rem] grid-cols-2 gap-6 lg:max-w-[48%] lg:grid-cols-1 lg:gap-4">
                  {['BLR', 'MAA'].map((code) => (
                    <div key={code} className="flex flex-col-reverse">
                      <dt className="t-small mt-1 font-semibold" style={{ color: INK[code] }}>
                        {CITIES[code].name}
                      </dt>
                      <dd className="t-head figures text-ink">{s.cities[code]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
