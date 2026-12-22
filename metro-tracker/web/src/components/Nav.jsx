import { isoLabel } from '../lib/format.js';
import { reloadInPlace } from '../lib/keepPlace.js';
import useNewFigures from '../lib/useNewFigures.js';
import ShareButton from './ShareButton.jsx';

const LINKS = [
  { href: '#rounds', label: 'Rounds' },
  { href: '#timetables', label: 'Timetables' },
  { href: '#deadlines', label: 'Deadlines' },
  { href: '#method', label: 'Method' },
];

/* A plain bar: the name, four links, one action. When newer figures come in while the page is open
   it says so here, over nothing, and the reader decides when to turn to them. */
export default function Nav() {
  const checked = useNewFigures();
  return (
    <header className="page-x fixed inset-x-0 top-0 z-50 flex h-[var(--bar)] items-center justify-between gap-6 bg-ground">
      <div className="flex items-center">
        <a href="#top" className={`t-small font-semibold tracking-tight text-ink ${checked ? 'hidden sm:inline' : ''}`}>
          The metro race
        </a>
        <div role="status" className={checked ? 'flex items-center gap-4 sm:ml-6' : ''}>
          {checked && (
            <>
              <button type="button" onClick={reloadInPlace} className="button compact">
                Show new figures
              </button>
              <span className="t-small sr-only text-muted lg:not-sr-only">checked {isoLabel(checked)}</span>
            </>
          )}
        </div>
      </div>
      <nav aria-label="Sections" className="flex items-center gap-6">
        <ul className="hidden items-center gap-6 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="t-small text-ink underline-offset-4 transition-colors hover:underline">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#rounds" className={`t-small text-ink underline underline-offset-4 md:hidden ${checked ? 'max-[359px]:hidden' : ''}`}>
          Rounds
        </a>
        <ShareButton className="button compact" label="Share" />
      </nav>
    </header>
  );
}
