import { CHECKED } from '../data/race.js';
import ShareButton from '../components/ShareButton.jsx';
import ModelCredit from '../components/ModelCredit.jsx';
import { PHOTOS, PHOTO_LICENCE } from '../data/photos.js';

const LINKS = [
  { href: '#rounds', label: 'The eight rounds' },
  { href: '#timetables', label: 'If every date holds' },
  { href: '#deadlines', label: 'Every deadline' },
  { href: '#top', label: 'Back to the scoreboard' },
];

/* The close, in the inverse colours: an invitation, one action, and the race's
   name cut by the foot of the screen. */
export default function Footer() {
  return (
    <footer aria-labelledby="close-title" className="page-x relative flex min-h-[100svh] flex-col overflow-hidden bg-[var(--pearl)] pt-[14svh] text-[var(--navy)]">
      <div className="grid grid-cols-12 gap-x-6 gap-y-10">
        <div className="col-span-12 lg:col-span-7">
          <h2 id="close-title" className="t-head max-w-[13ch]">
            Hold both to the next deadline
          </h2>
          <ShareButton className="button on-pearl mt-10" />
        </div>
        <ul className="col-span-12 flex flex-wrap gap-x-6 gap-y-3 lg:col-span-3 lg:col-start-10 lg:flex-col">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="link t-body">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="t-small relative z-10 mt-auto flex flex-col justify-between gap-2 pb-[2vw] pt-16 lg:flex-row lg:gap-8">
        <p className="max-w-[70ch]">
          Figures checked {CHECKED}. Photographs from Wikimedia Commons under{' '}
          <a href={PHOTO_LICENCE.url} className="link" target="_blank" rel="noreferrer">
            {PHOTO_LICENCE.name}
          </a>
          :{' '}
          {Object.values(PHOTOS).map((p, i, all) => (
            <span key={p.src}>
              <a href={p.credit.page} className="link" target="_blank" rel="noreferrer">
                {p.credit.title}
              </a>{' '}
              by {p.credit.creator}
              {i < all.length - 1 ? '; ' : '.'}
            </span>
          ))}
        </p>
        <ModelCredit className="lg:max-w-[40ch] lg:text-right" />
      </div>
      <p aria-hidden="true" className="pointer-events-none -mb-[0.24em] select-none whitespace-nowrap text-[28vw] font-black leading-[0.8] tracking-[-0.06em] sm:text-[22vw]">
        The metro race
      </p>
    </footer>
  );
}
