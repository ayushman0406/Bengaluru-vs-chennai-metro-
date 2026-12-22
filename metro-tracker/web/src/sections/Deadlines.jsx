import { CITIES } from '../data/live.js';
import { DEADLINES } from '../data/race.js';
import { PHOTOS } from '../data/photos.js';
import useEntrance from '../lib/useEntrance.js';

/* Every corridor: when it was first promised, and when it opened or is due. */
export default function Deadlines() {
  const ref = useEntrance();
  return (
    <section ref={ref} id="deadlines" aria-labelledby="deadlines-title" className="page-x relative bg-ground py-[18svh]">
      <h2 id="deadlines-title" data-enter className="t-head max-w-[20ch] indent-[3vw]">
        First promised, and when it lands
      </h2>
      <div className="mt-24 grid grid-cols-12 gap-x-6">
        <figure data-enter className="order-2 col-span-8 col-start-5 mt-16 self-end sm:col-span-6 sm:col-start-7 lg:order-1 lg:col-span-4 lg:col-start-1 lg:mt-0">
          <img src={PHOTOS.porur.src} width={PHOTOS.porur.width} height={PHOTOS.porur.height} decoding="async" alt={PHOTOS.porur.alt} className="aspect-[4/5] w-full object-cover" />
          <figcaption className="t-small mt-3 text-muted">{PHOTOS.porur.caption}</figcaption>
        </figure>
        <p data-enter className="t-small order-1 col-span-12 hidden text-muted lg:col-span-1 lg:col-start-7 lg:block">
          Corridors
        </p>
        <div className="order-1 col-span-12 lg:order-2 lg:col-span-5 lg:col-start-8">
          {DEADLINES.map((group) => (
            <table key={group.code} data-enter className="w-full table-fixed border-collapse [&:not(:first-child)]:mt-11">
              <caption className="t-body pb-4 text-left font-semibold" style={{ color: group.code === 'BLR' ? 'var(--blr)' : 'var(--maa)' }}>
                {CITIES[group.code].name}
              </caption>
              {/* The same columns for both cities, each wide enough on a phone to keep a date on one line. */}
              <colgroup>
                <col className="w-[38%]" />
                <col className="w-[28%]" />
                <col />
              </colgroup>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Corridor</th>
                  <th scope="col">First promised</th>
                  <th scope="col">Opened or due</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((r) => (
                  <tr key={r.id} className="align-baseline">
                    <th scope="row" className="t-small py-[13px] pr-4 text-left font-normal text-muted">
                      <span className="flex items-baseline gap-2">
                        <span className="h-2.5 w-2.5 shrink-0" style={{ background: r.color || 'var(--muted)' }} aria-hidden="true" />
                        {r.line}
                      </span>
                    </th>
                    <td className="t-small py-[13px] pr-4 text-ink">{r.promised.replace('Promised ', '')}</td>
                    <td className="t-small py-[13px] text-right text-ink">
                      {r.when}
                      {r.late && <span className="block text-muted">{r.late}</span>}
                      {r.open && <span className="block text-muted">{r.open}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </div>
    </section>
  );
}
