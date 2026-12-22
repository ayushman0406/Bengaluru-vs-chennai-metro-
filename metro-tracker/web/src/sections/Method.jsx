import { CITIES, GAPS, READING, REVIEW, RULES, SCRAPED_LABEL, SOURCES } from '../data/live.js';
import { GAP_RULE, MEASURES_CAP, NOT_SCORED, PHASE_ROWS } from '../data/race.js';
import { UNAVAILABLE, rupees } from '../lib/format.js';
import useEntrance from '../lib/useEntrance.js';

const GAP_LABEL = { original_completion_date: 'first deadline', planned_stations: 'station count', audited_final_cost: 'audited final cost' };

/* How the race is scored, what every phase cost, and where each figure comes from. */
export default function Method() {
  const ref = useEntrance();
  return (
    <section ref={ref} id="method" aria-labelledby="method-title" className="page-x relative bg-surface py-[18svh]">
      <h2 id="method-title" data-enter className="t-head max-w-[14ch]">
        How the score is kept
      </h2>

      <div className="mt-20 grid grid-cols-12 gap-x-6 gap-y-16">
        <div className="col-span-12 lg:col-span-5">
          <h3 data-enter className="t-lead">How the race is scored</h3>
          <ul className="mt-6 space-y-4">
            {RULES.map((r) => (
              <li key={r} data-enter className="t-body max-w-[52ch] text-ink">
                {r}
              </li>
            ))}
            <li data-enter className="t-body max-w-[52ch] text-ink">
              {MEASURES_CAP} scored rounds, one point each. Each round states in the data whether the higher or the lower figure wins, so the page never guesses. Network length and station count are {NOT_SCORED.charAt(0).toLowerCase() + NOT_SCORED.slice(1)}
            </li>
            <li data-enter className="t-body max-w-[52ch] text-ink">
              {GAP_RULE}
            </li>
          </ul>

          <figure data-enter className="mt-16">
            <img src="/images/noses.jpg" width="1300" height="867" decoding="async" alt="Two metro trains side by side with their noses level: the left one white and blue with Bengaluru on its destination board, the right one white and orange with Chennai on its own." className="aspect-[3/2] w-full object-cover" />
            <figcaption className="t-small mt-3 text-muted">Blue for Bengaluru, orange for Chennai: every figure on this page uses the same two colours. Illustrative 3D models.</figcaption>
          </figure>

          <h3 data-enter className="t-lead mt-16">Still missing</h3>
          <ul className="mt-6 space-y-2">
            {GAPS.map((g) => (
              <li key={`${g.metro}-${g.name}`} data-enter className="t-body text-ink">
                {CITIES[g.metro].name}, {g.name}: {g.missing.map((m) => GAP_LABEL[m] || m).join(' and ')} {UNAVAILABLE.toLowerCase()}.
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-12 lg:col-span-6 lg:col-start-7">
          <h3 data-enter className="t-lead">What each phase cost</h3>
          <ul data-enter className="figures mt-6 space-y-5 sm:hidden">
            {PHASE_ROWS.map((p) => (
              <li key={p.id} className="t-small">
                <p className="font-semibold" style={{ color: p.metro === 'BLR' ? 'var(--blr)' : 'var(--maa)' }}>
                  {p.city} {p.name}, {p.km} km
                </p>
                <p className="text-ink">
                  Sanctioned {rupees(p.sanctionedCr)} ({p.sanctionedYear}).{' '}
                  {p.overrunPct === null ? 'No revised figure.' : `Now ${rupees(p.currentCr)} (${p.currentYear}), ${p.overrunPct}% over.`}
                </p>
              </li>
            ))}
          </ul>
          <div data-enter className="mt-6 hidden sm:block">
            <table className="figures w-full border-collapse text-left">
              <thead>
                <tr className="t-small text-muted">
                  <th scope="col" className="py-3 pr-4 font-normal">Phase</th>
                  <th scope="col" className="py-3 pr-4 text-right font-normal">Length</th>
                  <th scope="col" className="py-3 pr-4 text-right font-normal">Sanctioned</th>
                  <th scope="col" className="py-3 pr-4 text-right font-normal">Now</th>
                  <th scope="col" className="py-3 text-right font-normal">Over</th>
                </tr>
              </thead>
              <tbody className="t-small">
                {PHASE_ROWS.map((p) => (
                  <tr key={p.id} className="border-t border-[var(--tint-2)]">{/* taste-skill-ignore: a real table keeps its row rules */}
                    <th scope="row" className="py-3 pr-4 font-semibold" style={{ color: p.metro === 'BLR' ? 'var(--blr)' : 'var(--maa)' }}>
                      {p.city} {p.name}
                    </th>
                    <td className="py-3 pr-4 text-right">{p.km} km</td>
                    <td className="py-3 pr-4 text-right">
                      {rupees(p.sanctionedCr)} <span className="text-muted">({p.sanctionedYear})</span>
                    </td>
                    <td className="py-3 pr-4 text-right">
                      {p.overrunPct === null ? <span className="text-muted">No revision</span> : <>{rupees(p.currentCr)} <span className="text-muted">({p.currentYear})</span></>}
                    </td>
                    <td className="py-3 text-right">{p.overrunPct === null ? '—' : `+${p.overrunPct}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 data-enter className="t-lead mt-16">Sources</h3>
          <ul className="mt-6 space-y-4">
            {SOURCES.map((s) => (
              <li key={s.id} data-enter className="t-body text-ink">
                <a href={s.url} className="link break-words" target="_blank" rel="noreferrer">
                  {new URL(s.url).hostname.replace(/^www\./, '')}
                </a>{' '}
                <span className="text-muted">({CITIES[s.metro].name})</span>
                <span className="t-small mt-1 block max-w-[56ch] text-muted">{s.role}</span>
              </li>
            ))}
          </ul>
          <p data-enter className="t-small mt-8 max-w-[56ch] text-muted">
            {READING ?? `The sources were last read on ${SCRAPED_LABEL}.`} A figure on this page changes only once a person has checked it.
          </p>

          {REVIEW.length > 0 && (
            <>
              <h3 data-enter className="t-lead mt-16">Waiting for a check</h3>
              <ul className="mt-6 space-y-4">
                {REVIEW.map((r) => (
                  <li key={r.id} data-enter className="t-body max-w-[52ch] text-ink">
                    <a href={r.url} className="link" target="_blank" rel="noreferrer">
                      {r.by}
                    </a>
                    {r.text.slice(r.by.length)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
