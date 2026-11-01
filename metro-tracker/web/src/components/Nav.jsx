import ShareButton from './ShareButton.jsx';

const LINKS = [
  { href: '#rounds', label: 'Rounds' },
  { href: '#timetables', label: 'Timetables' },
  { href: '#deadlines', label: 'Deadlines' },
  { href: '#method', label: 'Method' },
];

/* A plain bar: the name, four links, one action. */
export default function Nav() {
  return (
    <header className="page-x fixed inset-x-0 top-0 z-50 flex h-[var(--bar)] items-center justify-between gap-6 bg-ground">
      <a href="#top" className="t-small font-semibold tracking-tight text-ink">
        The metro race
      </a>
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
        <a href="#rounds" className="t-small text-ink underline underline-offset-4 md:hidden">
          Rounds
        </a>
        <ShareButton className="button min-h-[40px] px-4 t-small" label="Share" />
      </nav>
    </header>
  );
}
