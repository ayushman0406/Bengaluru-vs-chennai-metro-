import { CITIES, OPENINGS } from '../data/overview.js';
import { DEADLINES } from '../data/race.js';
import { monthLabel } from '../lib/format.js';
import useEntrance from '../lib/useEntrance.js';

const partOpen = (code, line) => OPENINGS.find((o) => o.metro === code && o.line === line);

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
          <img src="/images/head-on.jpg" width="800" height="1000" decoding="async" alt="The train seen head on: a white nose cone framed by the blue sweep, with lamp housings under the windscreen." className="aspect-[4/5] w-full object-cover" />
          <figcaption className="t-small mt-3 text-muted">Illustrative 3D model</figcaption>
        </figure>
        <p data-enter className="t-small order-1 col-span-12 hidden text-muted lg:col-span-1 lg:col-start-7 lg:block">
          Corridors
        </p>
        <div className="order-1 col-span-12 lg:order-2 lg:col-span-5 lg:col-start-8">
          {DEADLINES.map((group) => (
            <table key={group.code} data-enter className="w-full border-collapse [&:not(:first-child)]:mt-11">
              <caption className="t-body pb-4 text-left font-semibold" style={{ color: group.code === 'BLR' ? 'var(--blr)' : 'var(--maa)' }}>
                {CITIES[group.code].name}
              </caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Corridor</th>
                  <th scope="col">First promised</th>
                  <th scope="col">Opened or due</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((r) => {
                  const part = r.partly ? partOpen(group.code, r.line) : null;
                  return (
                    <tr key={r.id} className="align-baseline">
                      <th scope="row" className="t-small py-[13px] pr-4 text-left font-normal text-muted">
                        <span className="mr-2 inline-block h-2.5 w-2.5" style={{ background: r.color || 'var(--muted)' }} aria-hidden="true" />
                        {r.line}
                      </th>
                      <td className="t-small py-[13px] pr-4 text-ink">{r.promised.replace('Promised ', '')}</td>
                      <td className="t-small py-[13px] text-right text-ink">
                        {r.when}
                        {r.late && <span className="block text-muted">{r.late}</span>}
                        {part && <span className="block text-muted">{part.km} km open since {monthLabel(part.date.slice(0, 7))}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}
        </div>
      </div>
    </section>
  );
}
